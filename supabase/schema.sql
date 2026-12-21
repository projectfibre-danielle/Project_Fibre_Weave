-- Project Fibre: Weave — Supabase Schema, Indexes, Triggers & RLS Policies
-- Run this entire script in the Supabase SQL Editor.

-- ---------------------------------------------------------------------------
-- 1. Shared updated_date trigger helper
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 2. Profiles (maps Base44 User + is_pro flag)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'user' check (role in ('admin', 'user')),
  is_pro boolean not null default false,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

-- Automatically create a profile row whenever a user signs up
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

-- Prevent authenticated clients from modifying is_pro, role, or email directly
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_syncing boolean;
begin
  v_syncing := coalesce(current_setting('pfw.syncing_auth_email', true), '') = 'on';

  if auth.role() = 'authenticated' then
    if new.is_pro is distinct from old.is_pro then
      raise exception 'is_pro cannot be modified from the client';
    end if;
    if new.role is distinct from old.role then
      raise exception 'role cannot be modified from the client';
    end if;
    if new.email is distinct from old.email and not v_syncing then
      raise exception 'email cannot be modified directly from the client; use email change verification';
    end if;
  end if;
  new.updated_date = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_fields on public.profiles;
create trigger trg_profiles_protect_fields
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- Keep public.profiles.email synced whenever Supabase Auth verifies an email change
create or replace function public.handle_user_email_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    perform set_config('pfw.syncing_auth_email', 'on', true);
    update public.profiles
    set
      email = new.email,
      updated_date = now()
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.handle_user_email_updated();

-- Security-definer helpers so RLS policies can inspect profiles/draft counts without recursion
create or replace function public.current_profile_is_pro()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_pro from public.profiles p where p.id = auth.uid()), false);
$$;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.role from public.profiles p where p.id = auth.uid()), 'user');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_profile_role() = 'admin';
$$;

alter table public.profiles enable row level security;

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

-- ---------------------------------------------------------------------------
-- 3. WeavingDraft -> public.weaving_drafts
-- ---------------------------------------------------------------------------
create table if not exists public.weaving_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Untitled Draft',
  shafts integer not null default 4,
  treadles integer not null default 6,
  warp_ends integer not null default 24,
  weft_picks integer not null default 24,
  threading jsonb not null default '[]'::jsonb,
  tie_up jsonb not null default '[]'::jsonb,
  countermarch_tie_up jsonb not null default '[]'::jsonb,
  treadling jsonb not null default '[]'::jsonb,
  warp_colors jsonb not null default '[]'::jsonb,
  weft_colors jsonb not null default '[]'::jsonb,
  color_palette jsonb not null default '[]'::jsonb,
  threading_brackets jsonb not null default '[]'::jsonb,
  treadling_brackets jsonb not null default '[]'::jsonb,
  sinking_shaft boolean not null default false,
  countermarch boolean not null default false,
  multiple_treadles boolean not null default false,
  treadle_layers jsonb not null default '[]'::jsonb,
  notes text default '',
  epi text default '',
  ppi text default '',
  reed_dpi text default '',
  double_width boolean not null default false,
  planned_width text default '',
  planned_length text default '',
  loom_waste text default '',
  take_up text default '',
  take_up_mode text not null default 'percent' check (take_up_mode in ('percent', 'in', 'cm')),
  units text not null default 'in' check (units in ('in', 'cm')),
  yarns_needed text default '',
  yarn_details jsonb not null default '[]'::jsonb,
  threading_repeats text default '',
  threading_repeat_mode text not null default 'auto' check (threading_repeat_mode in ('auto', 'custom')),
  treadling_repeats text default '',
  treadling_repeat_mode text not null default 'auto' check (treadling_repeat_mode in ('auto', 'custom')),
  multi_project_enabled boolean not null default false,
  outer_fringe_start text default '',
  outer_fringe_end text default '',
  divider_mode text not null default 'cut_fringe' check (divider_mode in ('none', 'fixed', 'cut_fringe', 'custom')),
  divider_length text default '',
  divider_multiplier text default '2',
  warp_projects jsonb not null default '[]'::jsonb,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

create index if not exists idx_weaving_drafts_user_id
  on public.weaving_drafts (user_id);

create index if not exists idx_weaving_drafts_user_updated
  on public.weaving_drafts (user_id, updated_date desc);

drop trigger if exists trg_weaving_drafts_updated on public.weaving_drafts;
create trigger trg_weaving_drafts_updated
  before update on public.weaving_drafts
  for each row execute function public.set_updated_date();

-- Server-side 40-draft limit for all users
create or replace function public.can_create_weaving_draft(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select count(*) from public.weaving_drafts d where d.user_id = target_user_id) < 40;
$$;

create or replace function public.enforce_free_draft_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_create_weaving_draft(new.user_id) then
    raise exception 'You can save up to 40 drafts. Delete an existing draft to make room for a new one.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_weaving_drafts_free_limit on public.weaving_drafts;
create trigger trg_weaving_drafts_free_limit
  before insert on public.weaving_drafts
  for each row execute function public.enforce_free_draft_limit();

alter table public.weaving_drafts enable row level security;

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

-- ---------------------------------------------------------------------------
-- 4. DraftRevision -> public.draft_revisions
-- ---------------------------------------------------------------------------
create table if not exists public.draft_revisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  draft_id uuid not null references public.weaving_drafts (id) on delete cascade,
  title text default '',
  shafts integer,
  treadles integer,
  warp_ends integer,
  weft_picks integer,
  threading jsonb not null default '[]'::jsonb,
  tie_up jsonb not null default '[]'::jsonb,
  countermarch_tie_up jsonb not null default '[]'::jsonb,
  treadling jsonb not null default '[]'::jsonb,
  warp_colors jsonb not null default '[]'::jsonb,
  weft_colors jsonb not null default '[]'::jsonb,
  threading_brackets jsonb not null default '[]'::jsonb,
  treadling_brackets jsonb not null default '[]'::jsonb,
  sinking_shaft boolean not null default false,
  countermarch boolean not null default false,
  multiple_treadles boolean not null default false,
  treadle_layers jsonb not null default '[]'::jsonb,
  notes text default '',
  epi text default '',
  ppi text default '',
  reed_dpi text default '',
  double_width boolean not null default false,
  planned_width text default '',
  planned_length text default '',
  loom_waste text default '',
  take_up text default '',
  take_up_mode text not null default 'percent' check (take_up_mode in ('percent', 'in', 'cm')),
  units text not null default 'in' check (units in ('in', 'cm')),
  yarns_needed text default '',
  yarn_details jsonb not null default '[]'::jsonb,
  threading_repeats text default '',
  threading_repeat_mode text not null default 'auto' check (threading_repeat_mode in ('auto', 'custom')),
  treadling_repeats text default '',
  treadling_repeat_mode text not null default 'auto' check (treadling_repeat_mode in ('auto', 'custom')),
  multi_project_enabled boolean not null default false,
  outer_fringe_start text default '',
  outer_fringe_end text default '',
  divider_mode text not null default 'cut_fringe' check (divider_mode in ('none', 'fixed', 'cut_fringe', 'custom')),
  divider_length text default '',
  divider_multiplier text default '2',
  warp_projects jsonb not null default '[]'::jsonb,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

create index if not exists idx_draft_revisions_user_id
  on public.draft_revisions (user_id);

create index if not exists idx_draft_revisions_draft_id
  on public.draft_revisions (draft_id, created_date desc);

drop trigger if exists trg_draft_revisions_updated on public.draft_revisions;
create trigger trg_draft_revisions_updated
  before update on public.draft_revisions
  for each row execute function public.set_updated_date();

alter table public.draft_revisions enable row level security;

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

-- ---------------------------------------------------------------------------
-- 5. LoomSetting -> public.loom_settings
-- ---------------------------------------------------------------------------
create table if not exists public.loom_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  shafts integer not null default 4,
  treadles integer not null default 6,
  sinking_shaft boolean not null default false,
  countermarch boolean not null default false,
  multiple_treadles boolean not null default false,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

create index if not exists idx_loom_settings_user_id
  on public.loom_settings (user_id);

drop trigger if exists trg_loom_settings_updated on public.loom_settings;
create trigger trg_loom_settings_updated
  before update on public.loom_settings
  for each row execute function public.set_updated_date();

alter table public.loom_settings enable row level security;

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

-- ---------------------------------------------------------------------------
-- 6. YarnStash -> public.yarn_stash
-- ---------------------------------------------------------------------------
create table if not exists public.yarn_stash (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color_name text default '',
  color_hex text default '',
  fiber text default '',
  construction text default '',
  wpi text default '',
  grams numeric,
  yards numeric,
  notes text default '',
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

create index if not exists idx_yarn_stash_user_id
  on public.yarn_stash (user_id);

drop trigger if exists trg_yarn_stash_updated on public.yarn_stash;
create trigger trg_yarn_stash_updated
  before update on public.yarn_stash
  for each row execute function public.set_updated_date();

alter table public.yarn_stash enable row level security;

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

-- ---------------------------------------------------------------------------
-- 7. CompanionSession -> public.companion_sessions
-- ---------------------------------------------------------------------------
create table if not exists public.companion_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  draft_id uuid not null references public.weaving_drafts (id) on delete cascade,
  draft_title text default '',
  kind text not null check (kind in ('weaving', 'warping')),
  position integer not null default 0,
  reed_size numeric,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

create index if not exists idx_companion_sessions_user_id
  on public.companion_sessions (user_id);

create index if not exists idx_companion_sessions_draft_id
  on public.companion_sessions (draft_id);

create unique index if not exists idx_companion_sessions_unique_user_draft_kind
  on public.companion_sessions (user_id, draft_id, kind);

drop trigger if exists trg_companion_sessions_updated on public.companion_sessions;
create trigger trg_companion_sessions_updated
  before update on public.companion_sessions
  for each row execute function public.set_updated_date();

alter table public.companion_sessions enable row level security;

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

-- ---------------------------------------------------------------------------
-- 8. ColorPalette -> public.color_palettes
-- ---------------------------------------------------------------------------
create table if not exists public.color_palettes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  colors jsonb not null default '[]'::jsonb,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

create index if not exists idx_color_palettes_user_id
  on public.color_palettes (user_id);

drop trigger if exists trg_color_palettes_updated on public.color_palettes;
create trigger trg_color_palettes_updated
  before update on public.color_palettes
  for each row execute function public.set_updated_date();

alter table public.color_palettes enable row level security;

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

-- ---------------------------------------------------------------------------
-- 9. CompletedProject -> public.completed_projects
-- ---------------------------------------------------------------------------
create table if not exists public.completed_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  draft_id uuid references public.weaving_drafts (id) on delete set null,
  draft_title text default '',
  units text not null default 'in' check (units in ('in', 'cm')),
  weaving_width text,
  planned_length text,
  fringe text,
  ppi text,
  epi text,
  reed_dpi text,
  reed_length text,
  total_picks integer,
  off_loom_width numeric,
  off_loom_length numeric,
  width_after_finishing numeric,
  length_after_finishing numeric,
  shrinkage_pct numeric,
  take_up_pct numeric,
  yarn_deducted boolean not null default false,
  notes text default '',
  yarn_details jsonb not null default '[]'::jsonb,
  draft_snapshot jsonb,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.completed_projects
  add column if not exists off_loom_width numeric,
  add column if not exists off_loom_length numeric;

create index if not exists idx_completed_projects_user_id
  on public.completed_projects (user_id);

alter table public.completed_projects enable row level security;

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

-- ---------------------------------------------------------------------------
-- 10. Self-Service Account Deletion RPC & Full Public RLS Enforcement
-- ---------------------------------------------------------------------------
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

  delete from public.completed_projects where user_id = v_user_id;
  delete from public.companion_sessions where user_id = v_user_id;
  delete from public.draft_revisions where user_id = v_user_id;
  delete from public.weaving_drafts where user_id = v_user_id;
  delete from public.loom_settings where user_id = v_user_id;
  delete from public.yarn_stash where user_id = v_user_id;
  delete from public.color_palettes where user_id = v_user_id;
  delete from public.profiles where id = v_user_id;

  delete from auth.users where id = v_user_id;
end;
$$;

revoke all on function public.delete_my_account() from public;
revoke all on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

create or replace function public.cancel_my_pending_email_change()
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
    raise exception 'Authentication required to cancel a pending email change.'
      using errcode = '42501';
  end if;

  update auth.users
  set
    email_change = '',
    email_change_token_new = '',
    email_change_token_current = '',
    email_change_confirm_status = 0,
    email_change_sent_at = null
  where id = v_user_id;
end;
$$;

revoke all on function public.cancel_my_pending_email_change() from public;
revoke all on function public.cancel_my_pending_email_change() from anon;
grant execute on function public.cancel_my_pending_email_change() to authenticated;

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


