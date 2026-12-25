-- WorkNaija Daily email alerts (preview/test mode)
-- Run only after owner approval. No anon/browser access: Vercel server functions
-- use SUPABASE_SERVICE_ROLE_KEY (server-only) after validating consent/tokens.
create extension if not exists pgcrypto;
create table if not exists public.email_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (position('@' in email) > 1),
  email_normalized text generated always as (lower(trim(email))) stored,
  status text not null default 'pending' check (status in ('pending','active','unsubscribed','bounced','complained')),
  preferences jsonb not null default '{}'::jsonb,
  consent_at timestamptz,
  consent_source text,
  consent_version text not null default 'alerts-v1',
  confirm_token_hash text,
  confirm_expires_at timestamptz,
  unsubscribe_token_hash text,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(email_normalized)
);
create table if not exists public.email_alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references public.email_subscribers(id) on delete cascade,
  job_ids uuid[] not null default '{}',
  provider text not null default 'resend',
  provider_message_id text,
  status text not null check (status in ('queued','sent','failed','dry_run')),
  error text,
  created_at timestamptz not null default now()
);
alter table public.email_subscribers enable row level security;
alter table public.email_alert_deliveries enable row level security;
-- Intentionally no anon/authenticated policies. Service role bypasses RLS server-side.
revoke all on public.email_subscribers from anon, authenticated;
revoke all on public.email_alert_deliveries from anon, authenticated;
create index if not exists email_subscribers_status_idx on public.email_subscribers(status);
create index if not exists email_alert_deliveries_subscriber_idx on public.email_alert_deliveries(subscriber_id, created_at desc);
