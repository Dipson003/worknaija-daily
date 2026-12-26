-- WorkNaija Daily Paystack TEST integration (run once in Supabase SQL editor).
-- Adds the combined Application Pack + Interview Prep package (₦10,000).
-- Manual approval is unchanged: Paystack success is recorded on the pending
-- payments row by the server webhook/verify endpoints; only Owner/Admin
-- approval starts CV work or Featured placement. No keys live in SQL.

begin;

-- cv_requests.package_type: add application_interview_combined.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.cv_requests'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%package_type%'
  loop
    execute format('alter table public.cv_requests drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.cv_requests
  add constraint cv_requests_package_type_check
  check (package_type in ('free_basic', 'premium_tailored', 'application_pack',
                          'interview_prep', 'application_interview_combined'));

-- payments.purpose: add cv_combined.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.payments'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%purpose%'
  loop
    execute format('alter table public.payments drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.payments
  add constraint payments_purpose_check
  check (purpose in ('featured_job', 'urgent_job', 'employer_branding',
                     'cv_premium', 'cv_application_pack', 'cv_interview_prep',
                     'cv_combined', 'other'));

-- One Paystack transaction can only ever attach to one payment row.
create unique index if not exists payments_provider_reference_uidx
  on public.payments (provider_reference)
  where provider_reference is not null;

-- Price guard: combined package is exactly ₦10,000 (1,000,000 kobo).
create or replace function private.guard_payment()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_role public.user_role := private.caller_role();
  v_expected bigint;
begin
  if private.is_privileged_context() then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and coalesce(current_setting('worknaija.system_update', true), '') = 'payment_proof_path'
     and (to_jsonb(new) - 'proof_storage_path' - 'updated_at')
       = (to_jsonb(old) - 'proof_storage_path' - 'updated_at') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.payer_id is not null and new.payer_id <> v_actor then
      raise exception 'Payments can only be created for yourself';
    end if;
    new.status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := null;
    new.proof_storage_path := null;
    if new.paid_at is not null and new.paid_at > now() + interval '1 day' then
      raise exception 'paid_at cannot be in the future';
    end if;
    if v_role not in ('owner', 'admin') then
      v_expected := case new.purpose
        when 'featured_job' then 1500000
        when 'urgent_job' then 2500000
        when 'employer_branding' then 5000000
        when 'cv_premium' then 300000
        when 'cv_application_pack' then 500000
        when 'cv_interview_prep' then 750000
        when 'cv_combined' then 1000000
        else null end;
      if v_expected is not null
         and (new.amount_kobo <> v_expected or new.currency <> 'NGN') then
        raise exception 'Amount does not match the published price for %', new.purpose;
      end if;
      if new.job_id is not null and v_actor is not null
         and not exists (select 1 from public.jobs j
                         where j.id = new.job_id and j.created_by = v_actor)
         and not private.owns_employer(new.employer_id) then
        raise exception 'You can only pay for your own job or employer profile';
      end if;
    end if;
    return new;
  end if;
  if new.id <> old.id or new.created_at <> old.created_at
     or new.amount_kobo <> old.amount_kobo
     or new.currency <> old.currency
     or new.reference <> old.reference
     or new.purpose <> old.purpose
     or new.payer_id is distinct from old.payer_id
     or new.employer_id is distinct from old.employer_id
     or new.job_id is distinct from old.job_id
     or new.cv_request_id is distinct from old.cv_request_id then
    raise exception 'Payment amount, reference and purpose are immutable';
  end if;
  if v_role in ('owner', 'admin') then
    if new.status <> old.status then
      if old.status = 'pending'
         and new.status in ('approved', 'rejected', 'cancelled', 'expired') then
        new.reviewed_by := v_actor;
        new.reviewed_at := now();
      elsif old.status = 'approved' and new.status = 'refunded' then
        new.reviewed_by := v_actor;
        new.reviewed_at := now();
      else
        raise exception 'Invalid payment status change: % to %', old.status, new.status;
      end if;
    end if;
    return new;
  end if;
  if old.payer_id is null or old.payer_id <> v_actor
     or old.status <> 'pending' or new.status <> 'cancelled'
     or (to_jsonb(new) - 'status' - 'updated_at')
      <> (to_jsonb(old) - 'status' - 'updated_at') then
    raise exception 'Payments are reviewed by WorkNaija; you may cancel a pending payment';
  end if;
  return new;
end;
$$;

-- Approval effect: combined package also moves the CV request to in_progress.
create or replace function private.apply_payment_approval()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then
    perform set_config('worknaija.system_update', 'payment_approval', true);
    if new.purpose = 'featured_job' and new.job_id is not null then
      update public.jobs
      set featured = true,
          featured_until = greatest(coalesce(featured_until, now()), now())
                           + interval '30 days'
      where id = new.job_id;
    elsif new.purpose = 'urgent_job' and new.job_id is not null then
      update public.jobs
      set urgent = true,
          urgent_until = greatest(coalesce(urgent_until, now()), now())
                         + interval '14 days'
      where id = new.job_id;
    elsif new.purpose = 'employer_branding' and new.employer_id is not null then
      update public.employers
      set branding_until = greatest(coalesce(branding_until, now()), now())
                           + interval '30 days'
      where id = new.employer_id;
    elsif new.purpose in ('cv_premium', 'cv_application_pack',
                          'cv_interview_prep', 'cv_combined')
          and new.cv_request_id is not null then
      update public.cv_requests
      set status = 'in_progress'
      where id = new.cv_request_id
        and status in ('queued', 'awaiting_info');
    end if;
    perform set_config('worknaija.system_update', '', true);
  end if;
  return new;
end;
$$;

commit;
