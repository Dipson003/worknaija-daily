-- WorkNaija Daily: Labour News weekly stories + Admin posting (26 Dec 2026). Idempotent.
-- Run once in Supabase SQL Editor for project worknaija-daily.
-- Public reads published stories only. Staff draft/submit; Owner/Admin publish.
begin;

do $$ begin
  create type public.labour_news_status as enum ('draft','pending_review','published','archived');
exception when duplicate_object then null; end $$;

create table if not exists public.labour_news (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 160),
  title text not null check (char_length(btrim(title)) between 8 and 220),
  category text not null check (category in ('Nigeria','Wages','Hiring','Government','Africa','World')),
  summary text not null check (char_length(btrim(summary)) between 30 and 600),
  body text not null check (char_length(btrim(body)) between 200 and 30000),
  author_name text not null default 'WorkNaija Daily' check (char_length(btrim(author_name)) between 2 and 120),
  hero_image_url text check (hero_image_url is null or (hero_image_url ~ '^https://[^[:space:]]+$' and char_length(hero_image_url) <= 2048)),
  chart_data jsonb not null default '[]'::jsonb check (jsonb_typeof(chart_data)='array' and jsonb_array_length(chart_data) <= 5),
  graph_caption text check (graph_caption is null or char_length(graph_caption) <= 600),
  sources jsonb not null default '[]'::jsonb check (jsonb_typeof(sources)='array' and jsonb_array_length(sources) <= 10),
  hashtags jsonb not null default '[]'::jsonb check (jsonb_typeof(hashtags)='array' and jsonb_array_length(hashtags) <= 10),
  status public.labour_news_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);
create index if not exists labour_news_status_published_idx on public.labour_news(status, published_at desc);
create index if not exists labour_news_category_idx on public.labour_news(category, published_at desc);

create or replace function private.guard_labour_news()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_role public.user_role := private.caller_role();
begin
  if private.is_privileged_context() then
    if new.status='published' and new.published_at is null then new.published_at := now(); end if;
    return new;
  end if;
  if v_role is null or v_role not in ('owner','admin','muse_poster','editor') then
    raise exception 'Labour News is staff only';
  end if;
  if tg_op='INSERT' then
    new.created_by := (select auth.uid());
    new.updated_by := (select auth.uid());
    if v_role in ('muse_poster','editor') and new.status not in ('draft','pending_review') then
      raise exception 'Muse Poster and Editor can draft or submit Labour News, not publish it';
    end if;
  else
    new.created_by := old.created_by;
    new.updated_by := (select auth.uid());
    if v_role in ('muse_poster','editor') then
      if old.created_by is distinct from (select auth.uid()) then raise exception 'You can edit only your own Labour News drafts'; end if;
      if old.status not in ('draft','pending_review') then raise exception 'Published Labour News can be changed by Owner or Admin only'; end if;
      if new.status not in ('draft','pending_review') then raise exception 'Muse Poster and Editor can draft or submit Labour News, not publish it'; end if;
    end if;
  end if;
  if new.status='published' then
    if jsonb_array_length(new.sources) < 1 then raise exception 'Published Labour News needs at least one source'; end if;
    if jsonb_array_length(new.chart_data) < 2 and coalesce(new.hero_image_url,'')='' then raise exception 'Published Labour News needs a chart or hero image'; end if;
    if coalesce(btrim(new.graph_caption),'')='' and coalesce(new.hero_image_url,'')='' then raise exception 'Published Labour News chart needs a source caption'; end if;
    if new.published_at is null then new.published_at := now(); end if;
  end if;
  return new;
end $$;

create or replace function private.audit_labour_news()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='INSERT' then
    perform private.write_audit('labour_news_created','labour_news',new.id::text,new.title,jsonb_build_object('slug',new.slug,'status',new.status));
    return new;
  elsif tg_op='UPDATE' then
    perform private.write_audit('labour_news_updated','labour_news',new.id::text,new.title,jsonb_build_object('slug',new.slug,'from',old.status,'to',new.status));
    return new;
  else
    perform private.write_audit('labour_news_deleted','labour_news',old.id::text,old.title,jsonb_build_object('slug',old.slug,'status',old.status));
    return old;
  end if;
end $$;

drop trigger if exists trg_labour_news_guard on public.labour_news;
create trigger trg_labour_news_guard before insert or update on public.labour_news
  for each row execute function private.guard_labour_news();
drop trigger if exists trg_labour_news_updated on public.labour_news;
create trigger trg_labour_news_updated before update on public.labour_news
  for each row execute function private.set_updated_at();
drop trigger if exists trg_labour_news_audit on public.labour_news;
create trigger trg_labour_news_audit after insert or update or delete on public.labour_news
  for each row execute function private.audit_labour_news();

alter table public.labour_news enable row level security;
drop policy if exists labour_news_select_public_or_staff on public.labour_news;
create policy labour_news_select_public_or_staff on public.labour_news
  for select to anon, authenticated
  using (status='published' or private.is_staff());
drop policy if exists labour_news_insert_staff on public.labour_news;
create policy labour_news_insert_staff on public.labour_news
  for insert to authenticated with check (private.is_staff());
drop policy if exists labour_news_update_staff on public.labour_news;
create policy labour_news_update_staff on public.labour_news
  for update to authenticated
  using (private.is_owner_or_admin() or (private.is_staff() and created_by=(select auth.uid()) and status in ('draft','pending_review')))
  with check (private.is_staff());
drop policy if exists labour_news_delete_owner_admin on public.labour_news;
create policy labour_news_delete_owner_admin on public.labour_news
  for delete to authenticated using (private.is_owner_or_admin());

revoke all on public.labour_news from public;
grant select on public.labour_news to anon;
grant select, insert, update, delete on public.labour_news to authenticated;
grant all on public.labour_news to service_role;

insert into public.labour_news
  (slug,title,category,summary,body,author_name,hero_image_url,chart_data,graph_caption,sources,hashtags,status,published_at)
values
('minimum-wage-70000-still-the-floor','Minimum wage: ₦70,000 is still the legal floor','Wages','Talk of a higher wage is not a new law yet. The floor in law is ₦70,000 a month, and the next review is the date to watch.','## What happened
The National Minimum Wage (Amendment) Act 2024 raised the national floor from ₦30,000 to ₦70,000 a month and shortened the review cycle to three years. Reports in late 2026 still describe ₦70,000 as the rate in law, with the next review falling due in 2027.
## Why it matters for job seekers
A demand, a proposal or a social media claim is not a salary. When an advert says pay is negotiable, the legal floor is only the starting point for covered employers, and lawful deductions can still affect take-home pay. Some small or part-time arrangements fall under exemptions in the Act, so the exact contract matters.
## What to do now
- Ask for the fixed monthly base in writing before you accept.
- Separate base pay from commission, transport and other allowances.
- Check whether pension and health cover are included, not only the headline figure.
## What is not decided yet
No higher national figure should be treated as agreed until it is enacted. WorkNaija will update this story when a new rate becomes law, not when it is only demanded.','WorkNaija Daily',null,'[{"label": "2019 floor", "value": 30000, "display": "₦30,000"}, {"label": "2024 floor", "value": 70000, "display": "₦70,000"}]'::jsonb,'National minimum wage floor, ₦ per month. Source: National Minimum Wage (Amendment) Act 2024, checked 26 Dec 2026.','[{"label": "Legal 500: legal implication of the new minimum wage", "url": "https://www.legal500.com/intelligence/nigeria/employment-and-hr/legal-implication-of-the-new-minimum-wage-in-nigeria"}, {"label": "Minimum wage review timing explained", "url": "https://qeeva.com/minimum-wage-review-2027-nigeria-employers-payroll-budget/"}]'::jsonb,'["#LabourNews", "#MinimumWage", "#NigeriaJobs"]'::jsonb,'published','2026-12-26T09:00:00+01:00'::timestamptz),
('nigeria-unemployment-figure-is-not-current','Nigeria unemployment: the 4.3% figure is not current','Nigeria','The widely quoted 4.3% unemployment rate is from Q2 2024. It must not be read as the labour market today.','## What happened
The National Bureau of Statistics reported unemployment at 4.3% in the second quarter of 2024, down from 5.3% in the first quarter. The same release put informal employment at 93.0% of employed people.
## Why it matters for job seekers
A low unemployment rate can hide insecure, informal or very low-paid work. It does not mean good vacancies are easy to find, and an old quarter must never be presented as the present position.
## What to do now
- Judge a vacancy by its written pay, hours, location and contract, not by a national headline rate.
- Ask whether the role is formal employment with pension and health cover.
- Keep applying through official employer routes and keep records of every application.
## What is not decided yet
Until a newer official labour force release is checked, WorkNaija will date every unemployment figure and label the quarter it belongs to.','WorkNaija Daily',null,'[{"label": "Unemployment Q1 2024", "value": 5.3, "display": "5.3%"}, {"label": "Unemployment Q2 2024", "value": 4.3, "display": "4.3%"}, {"label": "Informal employment Q2 2024", "value": 93, "display": "93.0%"}]'::jsonb,'Nigeria Labour Force Survey indicators, Q1 to Q2 2024. Informal employment is a different measure from unemployment. Source: National Bureau of Statistics, checked 26 Dec 2026.','[{"label": "NBS Nigeria Labour Force Survey Q2 2024 (PDF)", "url": "https://www.nigerianstat.gov.ng/pdfuploads/NLFS_Q2_2024.pdf"}, {"label": "BusinessDay report on the Q2 2024 release", "url": "https://businessday.ng/news/article/nigerias-unemployment-rate-slows-to-4-3-in-q2-2024/"}]'::jsonb,'["#LabourNews", "#NigeriaJobs", "#Unemployment"]'::jsonb,'published','2026-12-26T09:00:00+01:00'::timestamptz),
('africa-youth-work-neet-rate','Africa youth work: low unemployment can hide exclusion','Africa','Sub-Saharan Africa youth unemployment was 8.4% in 2025, while 21.6% of young people were not in employment, education or training.','## What happened
The International Labour Organization estimated sub-Saharan Africa youth unemployment at 8.4% in 2025, below the global youth rate of 12.4%. Its NEET rate for the subregion was higher, at 21.6%.
## Why it matters for job seekers
Many young people cannot afford to stay without any income, so they take informal work or stop searching. A lower unemployment rate alone does not prove that decent jobs are plentiful.
## What to do now
- Build proof employers can check: a clear CV, work samples and references.
- Treat unpaid or token-only offers carefully and ask for fixed pay in writing.
- Use training only when it leads to a named skill, certificate or employer route.
## What is not decided yet
Regional figures are not Nigeria figures. WorkNaija will keep country, region, year and age band on every chart so the comparison stays honest.','WorkNaija Daily',null,'[{"label": "Sub-Saharan Africa youth unemployment", "value": 8.4, "display": "8.4%"}, {"label": "Global youth unemployment", "value": 12.4, "display": "12.4%"}, {"label": "Sub-Saharan Africa NEET", "value": 21.6, "display": "21.6%"}]'::jsonb,'Young people aged 15 to 24, 2025. NEET means not in employment, education or training and uses a wider denominator than unemployment. Source: ILO Global Employment Trends for Youth 2026, checked 26 Dec 2026.','[{"label": "ILO Global Employment Trends for Youth 2026 (PDF)", "url": "https://www.ilo.org/sites/default/files/2026-08/35066_PDFA_Web_ENG.pdf"}, {"label": "ITUC-Africa opinion on the ILO youth report", "url": "https://ituc-africa.org/IMG/pdf/1__expert_opinion_piece_ilo_youth_emplyment__report_en.pdf"}]'::jsonb,'["#LabourNews", "#YouthEmployment", "#AfricaJobs"]'::jsonb,'published','2026-12-26T09:00:00+01:00'::timestamptz)
on conflict (slug) do update set
  title=excluded.title, category=excluded.category, summary=excluded.summary, body=excluded.body,
  author_name=excluded.author_name, chart_data=excluded.chart_data, graph_caption=excluded.graph_caption,
  sources=excluded.sources, hashtags=excluded.hashtags, status='published', published_at=excluded.published_at,
  updated_at=now();

commit;

-- Verification: should return published_labour_news = 3 or more.
select count(*) as published_labour_news from public.labour_news where status='published';
select slug, category, status, published_at from public.labour_news order by published_at desc;
