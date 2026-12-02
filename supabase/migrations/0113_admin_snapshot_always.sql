-- Admin laser-fast: always serve the snapshot (2026-12-02).
--
-- Rebuilding overview/people/storage on open was the 1–8s Admin wait under
-- student load. Cron refreshes the row; the read path only returns it
-- (flags stay live). Every 2 minutes is fine — build is ~80ms when warm.

create or replace function public.admin_dashboard_refresh()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare b jsonb;
begin
  if not pg_try_advisory_xact_lock(hashtext('admin_dashboard_refresh')) then return; end if;
  /* Skip if another tick just wrote — cron may overlap. */
  if exists (
    select 1 from public.admin_dashboard_snapshot
     where id = 1 and built_at > now() - interval '90 seconds'
  ) then
    return;
  end if;
  b := public.admin_dashboard_build(182);
  if b is null then return; end if;
  insert into public.admin_dashboard_snapshot (id, cal, body, built_at) values (1, 182, b, now())
    on conflict (id) do update set cal = excluded.cal, body = excluded.body, built_at = excluded.built_at;
end;
$$;

/* Never rebuild on open. Stale snapshot beats a multi-second live build.
   Empty body only if the row was wiped before cron runs — migration refreshes
   once below so that should not happen in practice. */
create or replace function public.admin_dashboard(cal integer default 182)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare snap jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select s.body into snap from public.admin_dashboard_snapshot s where s.id = 1;
  return coalesce(snap, '{}'::jsonb) || jsonb_build_object(
    'flags', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_flags() x),
    'builtAt', (select s.built_at from public.admin_dashboard_snapshot s where s.id = 1)
  );
end;
$$;

select cron.unschedule(j.jobid) from cron.job j where j.jobname = 'admin-dashboard';
select cron.schedule('admin-dashboard', '*/2 * * * *', 'select public.admin_dashboard_refresh()');
select public.admin_dashboard_refresh();
