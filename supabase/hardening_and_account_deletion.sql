-- =============================================================================
-- Project Fibre: Weave — Security Hardening, Full RLS Verification & Account Deletion
-- Safe to run multiple times (idempotent) in the Supabase SQL Editor.
-- =============================================================================

-- 1. Harden trigger helper search_path (prevents schema search-path hijacking)
create or replace function public.set_updated_date()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_date = now();
  return new;
end;
$$;

-- 2. Minimal, safe profile creation on signup (Email OR Google OAuth)
--    Stores only id, email, trimmed/capped full_name, role='user', is_pro=false.
--    Does NOT store avatar URLs, provider tokens, or raw OAuth metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Weaver'
  );
  v_name := left(v_name, 120);

  insert into public.profiles (id, email, full_name, role, is_pro)
  values (
    new.id,
    new.email,
    v_name,
    'user',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Self-service account deletion RPC (no service_role key required on client)
--    Allows a signed-in user to permanently delete ONLY their own auth user and data.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required to delete an account.'
      using errcode = '42501';
  end if;

  -- Explicitly clear user-owned rows first (defensive even where ON DELETE CASCADE exists)
  delete from public.completed_projects where user_id = v_user_id;
  delete from public.companion_sessions where user_id = v_user_id;
  delete from public.draft_revisions where user_id = v_user_id;
  delete from public.weaving_drafts where user_id = v_user_id;
  delete from public.loom_settings where user_id = v_user_id;
  delete from public.yarn_stash where user_id = v_user_id;
  delete from public.color_palettes where user_id = v_user_id;
  delete from public.profiles where id = v_user_id;

  -- Remove the authentication account itself
  delete from auth.users where id = v_user_id;
end;
$$;

revoke all on function public.delete_my_account() from public;
revoke all on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

-- 4. Lock down privileges so anonymous callers cannot read or write user tables
revoke all on table
  public.profiles,
  public.weaving_drafts,
  public.draft_revisions,
  public.loom_settings,
  public.yarn_stash,
  public.companion_sessions,
  public.color_palettes,
  public.completed_projects
from anon;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table
  public.weaving_drafts,
  public.draft_revisions,
  public.loom_settings,
  public.yarn_stash,
  public.companion_sessions,
  public.color_palettes,
  public.completed_projects
to authenticated;

-- 5. Enable Row Level Security (RLS) on every base table in schema public
do $$
declare
  tbl record;
begin
  for tbl in
    select schemaname, tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format('alter table %I.%I enable row level security;', tbl.schemaname, tbl.tablename);
  end loop;
end;
$$;

-- 6. Ensure strict per-user RLS policies on all application tables
-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and is_pro = false
    and role = 'user'
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and is_pro = public.current_profile_is_pro()
    and role = public.current_profile_role()
  );

-- weaving_drafts
drop policy if exists "weaving_drafts_select_own" on public.weaving_drafts;
create policy "weaving_drafts_select_own"
  on public.weaving_drafts for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "weaving_drafts_insert_own" on public.weaving_drafts;
create policy "weaving_drafts_insert_own"
  on public.weaving_drafts for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.can_create_weaving_draft((select auth.uid()))
  );

drop policy if exists "weaving_drafts_update_own" on public.weaving_drafts;
create policy "weaving_drafts_update_own"
  on public.weaving_drafts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "weaving_drafts_delete_own" on public.weaving_drafts;
create policy "weaving_drafts_delete_own"
  on public.weaving_drafts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- draft_revisions
drop policy if exists "draft_revisions_select_own" on public.draft_revisions;
create policy "draft_revisions_select_own"
  on public.draft_revisions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "draft_revisions_insert_own" on public.draft_revisions;
create policy "draft_revisions_insert_own"
  on public.draft_revisions for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.weaving_drafts d
      where d.id = draft_id and d.user_id = (select auth.uid())
    )
  );

drop policy if exists "draft_revisions_update_own" on public.draft_revisions;
create policy "draft_revisions_update_own"
  on public.draft_revisions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "draft_revisions_delete_own" on public.draft_revisions;
create policy "draft_revisions_delete_own"
  on public.draft_revisions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- loom_settings
drop policy if exists "loom_settings_select_own" on public.loom_settings;
create policy "loom_settings_select_own"
  on public.loom_settings for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "loom_settings_insert_own" on public.loom_settings;
create policy "loom_settings_insert_own"
  on public.loom_settings for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "loom_settings_update_own" on public.loom_settings;
create policy "loom_settings_update_own"
  on public.loom_settings for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "loom_settings_delete_own" on public.loom_settings;
create policy "loom_settings_delete_own"
  on public.loom_settings for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- yarn_stash
drop policy if exists "yarn_stash_select_own" on public.yarn_stash;
create policy "yarn_stash_select_own"
  on public.yarn_stash for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "yarn_stash_insert_own" on public.yarn_stash;
create policy "yarn_stash_insert_own"
  on public.yarn_stash for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "yarn_stash_update_own" on public.yarn_stash;
create policy "yarn_stash_update_own"
  on public.yarn_stash for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "yarn_stash_delete_own" on public.yarn_stash;
create policy "yarn_stash_delete_own"
  on public.yarn_stash for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- companion_sessions
drop policy if exists "companion_sessions_select_own" on public.companion_sessions;
create policy "companion_sessions_select_own"
  on public.companion_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "companion_sessions_insert_own" on public.companion_sessions;
create policy "companion_sessions_insert_own"
  on public.companion_sessions for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.weaving_drafts d
      where d.id = draft_id and d.user_id = (select auth.uid())
    )
  );

drop policy if exists "companion_sessions_update_own" on public.companion_sessions;
create policy "companion_sessions_update_own"
  on public.companion_sessions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "companion_sessions_delete_own" on public.companion_sessions;
create policy "companion_sessions_delete_own"
  on public.companion_sessions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- color_palettes (strictly per-user so every user can only access their own palettes)
drop policy if exists "color_palettes_select_own_or_admin" on public.color_palettes;
drop policy if exists "color_palettes_select_own" on public.color_palettes;
create policy "color_palettes_select_own"
  on public.color_palettes for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "color_palettes_insert_own" on public.color_palettes;
create policy "color_palettes_insert_own"
  on public.color_palettes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "color_palettes_update_own_or_admin" on public.color_palettes;
drop policy if exists "color_palettes_update_own" on public.color_palettes;
create policy "color_palettes_update_own"
  on public.color_palettes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "color_palettes_delete_own_or_admin" on public.color_palettes;
drop policy if exists "color_palettes_delete_own" on public.color_palettes;
create policy "color_palettes_delete_own"
  on public.color_palettes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- completed_projects
drop policy if exists "completed_projects_select_own" on public.completed_projects;
create policy "completed_projects_select_own"
  on public.completed_projects for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "completed_projects_insert_own" on public.completed_projects;
create policy "completed_projects_insert_own"
  on public.completed_projects for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "completed_projects_update_own" on public.completed_projects;
create policy "completed_projects_update_own"
  on public.completed_projects for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "completed_projects_delete_own" on public.completed_projects;
create policy "completed_projects_delete_own"
  on public.completed_projects for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 7. Verification output: confirm every table in schema public has rowsecurity = true
select
  tablename,
  rowsecurity as rls_enabled
from pg_tables
where schemaname = 'public'
order by tablename;
