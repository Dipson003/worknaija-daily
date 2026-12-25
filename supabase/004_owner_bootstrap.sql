-- ============================================================================
-- WorkNaija Daily -- 004_owner_bootstrap.sql
-- Assigns the `owner` role to ONE existing Supabase Auth user.
--
-- BEFORE RUNNING:
--   1. Run 001, 002 and 003 first (in that exact order).
--   2. Create the owner account in Supabase Dashboard -> Authentication ->
--      Users -> "Add user" (email + strong password, auto-confirm), or send
--      an invite. Public sign-up stays disabled; see docs/SUPABASE_SETUP.md.
--      Creating the Auth user auto-creates a job_seeker profile via trigger.
--   3. Replace the placeholder email below with that exact email address.
--      This file deliberately contains NO real email, password or secret.
--   4. Run this file once in the SQL editor, then enable MFA (TOTP) for the
--      owner account and test sign-in at /admin.
--
-- Safety: if the placeholder is left unchanged, or no Auth user exists for
-- the email, this script raises an error and changes nothing.
-- Re-running it for the same owner is harmless (idempotent).
-- ============================================================================

begin;

do $$
declare
  -- >>> REPLACE THIS PLACEHOLDER with the owner's Auth email <<<
  v_owner_email constant text := 'REPLACE_WITH_OWNER_EMAIL@example.com';
  -- >>> REPLACE THIS PLACEHOLDER with the owner's display name <<<
  v_owner_name constant text := 'REPLACE_WITH_OWNER_FULL_NAME';
  v_user_id uuid;
begin
  if v_owner_email like 'REPLACE_WITH_%'
     or v_owner_name like 'REPLACE_WITH_%' then
    raise exception
      'Edit 004_owner_bootstrap.sql first: replace the placeholder email and name.';
  end if;

  select u.id into v_user_id
  from auth.users u
  where lower(u.email) = lower(btrim(v_owner_email));

  if v_user_id is null then
    raise exception
      'No Supabase Auth user found for %. Create/invite the owner in '
      'Authentication -> Users first, then re-run this file.', v_owner_email;
  end if;

  insert into public.profiles (id, email, full_name, role, is_active)
  values (v_user_id, lower(btrim(v_owner_email)), v_owner_name, 'owner', true)
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        role = 'owner',
        is_active = true;

  insert into public.audit_logs
    (actor_id, actor_email, actor_role, action, entity_type, entity_id, detail)
  values
    (v_user_id, lower(btrim(v_owner_email)), 'owner',
     'owner_bootstrapped', 'profile', v_user_id::text,
     'Owner role assigned by 004_owner_bootstrap.sql');
end $$;

commit;

-- Verify: exactly the owner row(s) should be listed. Keep this to one person
-- unless a second owner is a deliberate, documented decision.
select p.email, p.full_name, p.role, p.is_active, p.created_at
from public.profiles p
where p.role = 'owner'
order by p.created_at;

-- ============================================================================
-- Adding staff later (run manually, one person at a time, AFTER inviting
-- them in Authentication -> Users). Only the owner should do this.
-- Roles: admin | muse_poster | editor | employer | job_seeker.
-- Never share one account between people, and never put a password in SQL.
--
-- update public.profiles
-- set role = 'muse_poster', is_active = true
-- where email = 'REPLACE_WITH_STAFF_EMAIL@example.com';
--
-- To revoke access immediately (keeps history, kills the role everywhere):
-- update public.profiles set is_active = false
-- where email = 'REPLACE_WITH_STAFF_EMAIL@example.com';
-- ============================================================================
