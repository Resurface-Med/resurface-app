-- P2 hygiene (2026-12-02): prune load_timings; document shard/dirty DDL.

-- Drop load timing rows older than 90 days (keeps diagnostics, bounds growth).
create or replace function public.prune_load_timings()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare n integer;
begin
  delete from public.load_timings where created_at < now() - interval '90 days';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.prune_load_timings() from public, anon, authenticated;

select cron.unschedule(j.jobid) from cron.job j where j.jobname = 'prune-load-timings';
select cron.schedule('prune-load-timings', '17 4 * * *', 'select public.prune_load_timings()');
select public.prune_load_timings();

-- DDL that lived only on the live DB (0094/0095 never checked in).
create table if not exists public.featured_bundle_dirty (
  root_id uuid primary key references public.decks(id) on delete cascade,
  marked_at timestamptz not null default now()
);

create table if not exists public.featured_bundle_shard (
  root_id uuid primary key references public.decks(id) on delete cascade,
  body jsonb not null,
  built_at timestamptz not null default now()
);
alter table public.featured_bundle_shard
  add column if not exists hash text generated always as (md5(body::text)) stored;
