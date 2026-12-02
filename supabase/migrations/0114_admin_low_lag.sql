-- Admin low lag: every-minute cron + admin kick (2026-12-02).
--
-- Still never rebuild on the read path (laser-fast open). Freshness comes
-- from (1) cron every minute and (2) an admin-only kick when Admin opens
-- and the snapshot is older than ~20s. Build is ~80ms when warm — fine.

create or replace function public.admin_dashboard_refresh()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare b jsonb;
begin
  /* Cron has no jwt; an admin kick does — only admins may trigger it. */
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not pg_try_advisory_xact_lock(hashtext('admin_dashboard_refresh')) then return; end if;
  if exists (
    select 1 from public.admin_dashboard_snapshot
     where id = 1 and built_at > now() - interval '45 seconds'
  ) then
    return;
  end if;
  b := public.admin_dashboard_build(182);
  if b is null then return; end if;
  insert into public.admin_dashboard_snapshot (id, cal, body, built_at) values (1, 182, b, now())
    on conflict (id) do update set cal = excluded.cal, body = excluded.body, built_at = excluded.built_at;
end;
$$;

/* Returns the snapshot's built_at after ensuring it is fresh enough.
   true = rebuilt (or already fresh); clients refetch when rebuilt. */
create or replace function public.admin_dashboard_kick()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  age interval;
  before timestamptz;
  after timestamptz;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select built_at into before from public.admin_dashboard_snapshot where id = 1;
  age := case when before is null then interval '1 day' else now() - before end;
  if age > interval '20 seconds' then
    perform set_config('statement_timeout', '60s', true);
    perform public.admin_dashboard_refresh();
  end if;
  select built_at into after from public.admin_dashboard_snapshot where id = 1;
  return jsonb_build_object(
    'builtAt', after,
    'refreshed', before is distinct from after
  );
end;
$$;

revoke all on function public.admin_dashboard_kick() from public, anon;
grant execute on function public.admin_dashboard_kick() to authenticated;
/* Refresh stays callable by cron (postgres) and by kick (security definer). */
revoke all on function public.admin_dashboard_refresh() from public, anon, authenticated;

select cron.unschedule(j.jobid) from cron.job j where j.jobname = 'admin-dashboard';
select cron.schedule('admin-dashboard', '* * * * *', 'select public.admin_dashboard_refresh()');
