-- =============================================================================
-- Project Fibre: Weave — Safe Email Change Sync, Profile Protection & Cancel RPC
-- Safe to run multiple times (idempotent) in the Supabase SQL Editor.
-- =============================================================================

-- 1. Prevent authenticated clients from modifying role, is_pro, OR email directly.
--    Only the auth.users email-sync trigger (setting pfw.syncing_auth_email = 'on')
--    or server/admin contexts can update public.profiles.email.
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

-- 2. Automatically sync public.profiles.email when Supabase Auth confirms an email change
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

-- 3. Backfill any existing profile rows whose email drifted from auth.users.email
do $$
begin
  perform set_config('pfw.syncing_auth_email', 'on', true);
  update public.profiles p
  set
    email = u.email,
    updated_date = now()
  from auth.users u
  where p.id = u.id
    and p.email is distinct from u.email;
end;
$$;

-- 4. Allow a signed-in user to cancel ONLY their own pending email change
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

-- 5. Confirm RLS remains enabled on every table in schema public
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

-- Verification output
select tablename, rowsecurity as rls_enabled
from pg_tables
where schemaname = 'public'
order by tablename;
