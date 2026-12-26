-- WorkNaija Daily: aggregate visitors-per-day for Admin (26 Dec 2026). Idempotent.
create or replace function public.admin_analytics_summary(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare result jsonb; d int := greatest(1, least(coalesce(p_days,30), 90));
begin
  if not private.is_owner_or_admin() then raise exception 'Analytics are Owner/Admin only'; end if;
  with days as (
    select generate_series((now() at time zone 'Africa/Lagos')::date - (d-1), (now() at time zone 'Africa/Lagos')::date, interval '1 day')::date as day
  ), ev as (
    select (created_at at time zone 'Africa/Lagos')::date as day, event_type, session_id, path, referrer, job_id
    from public.events where created_at >= ((now() at time zone 'Africa/Lagos')::date - (d-1)) at time zone 'Africa/Lagos'
  ), daily as (
    select days.day,
      (select count(distinct session_id) from ev where ev.day=days.day and event_type='page_view') as visitors,
      (select count(*) from ev where ev.day=days.day and event_type='page_view') as page_views,
      (select count(*) from ev where ev.day=days.day and event_type='job_view') as job_views,
      (select count(*) from ev where ev.day=days.day and event_type='apply_click') as apply_clicks,
      (select count(*) from ev where ev.day=days.day and event_type='search') as searches,
      (select count(*) from public.cv_requests c where (c.created_at at time zone 'Africa/Lagos')::date=days.day) as cv_requests
    from days
  )
  select jsonb_build_object(
    'daily', coalesce((select jsonb_agg(to_jsonb(daily) order by day) from daily),'[]'::jsonb),
    'top_pages', coalesce((select jsonb_agg(x) from (select path, count(*) views from ev where event_type='page_view' group by path order by views desc limit 10) x),'[]'::jsonb),
    'top_jobs', coalesce((select jsonb_agg(x) from (select j.title, j.company, count(*) views from ev join public.jobs j on j.id=ev.job_id where ev.event_type='job_view' group by j.title,j.company order by views desc limit 10) x),'[]'::jsonb),
    'top_referrers', coalesce((select jsonb_agg(x) from (select split_part(regexp_replace(referrer,'^https?://',''),'/',1) host, count(*) views from ev where event_type='page_view' and referrer is not null and referrer<>'' group by host order by views desc limit 10) x),'[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke execute on function public.admin_analytics_summary(int) from public, anon;
grant execute on function public.admin_analytics_summary(int) to authenticated;
