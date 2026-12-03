-- Three cron jobs ran every minute, and pg_cron writes a "starting" and a
-- "completed" log line for each: ~8,600 Postgres log lines a day, against the
-- free plan's 1 GB of log ingestion (138% used on 2026-12-03). One job now
-- runs all three, each guarded so one failing does not stop the others.
create or replace function public.minute_tick() returns void
language plpgsql security definer set search_path = public as $$
begin
  begin perform public.featured_bundle_refresh();
  exception when others then raise warning 'featured_bundle_refresh: %', sqlerrm; end;
  begin perform public.featured_cdn_autosync();
  exception when others then raise warning 'featured_cdn_autosync: %', sqlerrm; end;
  begin perform public.admin_dashboard_tick();
  exception when others then raise warning 'admin_dashboard_tick: %', sqlerrm; end;
end;
$$;
revoke all on function public.minute_tick() from public, anon, authenticated;

select cron.unschedule(17);
select cron.unschedule(19);
select cron.alter_job(14, command := 'select public.minute_tick()');
-- cron history table grows by every run; keep a week.
delete from cron.job_run_details where end_time < now() - interval '7 days';
