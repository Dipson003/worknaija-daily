-- WorkNaija Daily stage 1 referral analytics, 30 Dec 2026.
-- No new table: source lives in events.metadata.source.
-- Optional index for source reporting. Safe to run once; Admin works without it.
create index if not exists events_source_idx
  on public.events ((metadata->>'source'), event_type, created_at desc);
