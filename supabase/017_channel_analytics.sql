-- WorkNaija Daily channel analytics, 1 Jan 2027. Run once after preview approval.
-- Aggregates public.events by normalised source channel and Africa/Lagos day.
-- Source comes from metadata.source (ref/utm_source captured client-side);
-- older events fall back to referrer host. WhatsApp usually sends no referrer,
-- so WhatsApp rows depend on tagged links: ref=whatsapp-channel / whatsapp-status / whatsapp-share.
create or replace function public.admin_channel_analytics_summary(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare result jsonb; d int := greatest(1, least(coalesce(p_days,30), 90));
begin
  if not private.is_owner_or_admin() then raise exception 'Analytics are Owner/Admin only'; end if;
  with ev as (
    select
      (created_at at time zone 'Africa/Lagos')::date as day,
      event_type, session_id,
      case
        when coalesce(metadata->>'source','') in ('x','twitter','t.co') then 'x'
        when coalesce(metadata->>'source','') = 'linkedin' then 'linkedin'
        when coalesce(metadata->>'source','') = 'whatsapp-channel' then 'whatsapp-channel'
        when coalesce(metadata->>'source','') = 'whatsapp-status' then 'whatsapp-status'
        when coalesce(metadata->>'source','') = 'whatsapp-share' then 'whatsapp-share'
        when coalesce(metadata->>'source','') in ('whatsapp','whatsapp-other') then 'whatsapp-other'
        when coalesce(metadata->>'source','') in ('google','google-search') then 'google-search'
        when coalesce(metadata->>'source','') in ('direct','internal','') then
          case
            when referrer ilike '%://t.co/%' or referrer ilike '%x.com/%' or referrer ilike '%twitter.com/%' then 'x'
            when referrer ilike '%linkedin.com/%' then 'linkedin'
            when referrer ilike '%whatsapp.com/%' then 'whatsapp-other'
            when referrer ilike '%google.%' then 'google-search'
            else 'direct'
          end
        else 'other'
      end as channel
    from public.events
    where created_at >= ((now() at time zone 'Africa/Lagos')::date - (d-1)) at time zone 'Africa/Lagos'
  ), totals as (
    select channel,
      count(distinct session_id) filter (where event_type='page_view') as visitors,
      count(*) filter (where event_type='page_view') as page_views,
      count(*) filter (where event_type='job_view') as job_views,
      count(*) filter (where event_type='apply_click') as apply_clicks,
      count(*) filter (where event_type='share_click') as share_clicks,
      count(*) filter (where event_type='search') as searches
    from ev group by channel
  ), daily as (
    select day, channel,
      count(distinct session_id) filter (where event_type='page_view') as visitors,
      count(*) filter (where event_type='job_view') as job_views,
      count(*) filter (where event_type='apply_click') as apply_clicks
    from ev group by day, channel
  )
  select jsonb_build_object(
    'days', d,
    'channels', coalesce((select jsonb_agg(to_jsonb(totals) order by visitors desc, job_views desc) from totals),'[]'::jsonb),
    'daily', coalesce((select jsonb_agg(to_jsonb(daily) order by day desc, visitors desc) from daily),'[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke execute on function public.admin_channel_analytics_summary(int) from public, anon;
grant execute on function public.admin_channel_analytics_summary(int) to authenticated;
