-- admin_dashboard_refresh ran every minute, day and night (~0.9 s each,
-- 1.3 GB of WAL in 11 days) though Admin is open a few times a day. Opening
-- Admin already shows the snapshot and kicks a rebuild when it is older than
-- 20 s (0114), so the minute cron now only keeps it fresh for 30 minutes
-- after an admin last kicked it.
alter table public.admin_dashboard_snapshot add column if not exists kicked_at timestamptz;

create or replace function public.admin_dashboard_kick() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  age interval;
  before timestamptz;
  after timestamptz;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.admin_dashboard_snapshot set kicked_at = now()
   where id = 1 and (kicked_at is null or kicked_at < now() - interval '1 minute');
  select built_at into before from public.admin_dashboard_snapshot where id = 1;
  age := case when before is null then interval '1 day' else now() - before end;
  if age > interval '20 seconds' then
    perform set_config('statement_timeout', '60s', true);
    perform public.admin_dashboard_refresh();
  end if;
  select built_at into after from public.admin_dashboard_snapshot where id = 1;
  return jsonb_build_object('builtAt', after, 'refreshed', before is distinct from after);
end;
$$;

create or replace function public.admin_dashboard_tick() returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.admin_dashboard_snapshot
              where id = 1 and kicked_at > now() - interval '30 minutes') then
    perform public.admin_dashboard_refresh();
  end if;
end;
$$;
revoke all on function public.admin_dashboard_tick() from public, anon, authenticated;

select cron.alter_job(17, command := 'select public.admin_dashboard_tick()');
