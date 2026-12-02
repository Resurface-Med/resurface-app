-- Disk IO: realistic crons + less work per tick (2026-12-02).
--
-- Every-minute featured compose (~5 MB) and admin snapshot rebuild were
-- burning the free plan's Disk IO. Modern clients read shards; the full
-- store only needs rewriting on publish (force). Admin can be a few
-- minutes stale.

-- Featured: rebuild dirty shards only; compose the legacy full store on force.
create or replace function public.featured_bundle_refresh(force boolean default false)
returns bigint
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v bigint;
  s bigint;
  changed timestamptz;
  rid uuid;
  body jsonb;
begin
  select version into s from featured_bundle_store where id = 1;
  if not pg_try_advisory_xact_lock(hashtext('featured_bundle_refresh')) then
    return s;
  end if;
  select version, changed_at into v, changed from featured_meta where id = 1;

  if force or s is null then
    insert into featured_bundle_dirty (root_id, marked_at)
      select deck_id, now() from featured_decks where listed
      on conflict (root_id) do update set marked_at = excluded.marked_at;
  end if;

  if not force and not exists (select 1 from featured_bundle_dirty) then
    return coalesce(s, v);
  end if;

  if s is not null
     and not force
     and changed is not null
     and changed > now() - interval '4 minutes'
     and exists (select 1 from featured_bundle_store where id = 1) then
    return s;
  end if;

  delete from featured_bundle_shard sh
   where not exists (select 1 from featured_decks f where f.deck_id = sh.root_id and f.listed);

  for rid in
    select d.root_id from featured_bundle_dirty d
     where exists (select 1 from featured_decks f where f.deck_id = d.root_id and f.listed)
  loop
    body := featured_bundle_build_root(rid);
    if body is null or body->'root' is null then
      delete from featured_bundle_shard where root_id = rid;
    else
      insert into featured_bundle_shard (root_id, body, built_at)
        values (rid, body, now())
        on conflict (root_id) do update
          set body = excluded.body, built_at = excluded.built_at;
    end if;
  end loop;

  delete from featured_bundle_dirty;

  for rid in
    select f.deck_id from featured_decks f
     where f.listed
       and not exists (select 1 from featured_bundle_shard s where s.root_id = f.deck_id)
  loop
    insert into featured_bundle_shard (root_id, body, built_at)
      values (rid, featured_bundle_build_root(rid), now())
      on conflict (root_id) do update
        set body = excluded.body, built_at = excluded.built_at;
  end loop;

  select version into v from featured_meta where id = 1;

  /* Full ~5 MB compose only on publish / empty store. Cron keeps shards
     fresh; phones already fetch those. Leave the legacy store alone
     otherwise so we do not rewrite megabytes every edit. */
  if force or s is null or not exists (select 1 from featured_bundle_store where id = 1 and body is not null) then
    insert into featured_bundle_store (id, version, body, built_at)
      values (1, v, jsonb_set(featured_bundle_compose(), '{version}', to_jsonb(v)), now())
      on conflict (id) do update
        set version = excluded.version,
            body = excluded.body,
            built_at = excluded.built_at;
  end if;

  return v;
end;
$$;

-- Admin snapshot: skip if still fresh (cron may overlap).
create or replace function public.admin_dashboard_refresh()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare b jsonb;
begin
  if not pg_try_advisory_xact_lock(hashtext('admin_dashboard_refresh')) then return; end if;
  if exists (
    select 1 from public.admin_dashboard_snapshot
     where id = 1 and built_at > now() - interval '4 minutes'
  ) then
    return;
  end if;
  b := public.admin_dashboard_build(182);
  if b is null then return; end if;
  insert into public.admin_dashboard_snapshot (id, cal, body, built_at) values (1, 182, b, now())
    on conflict (id) do update set cal = excluded.cal, body = excluded.body, built_at = excluded.built_at;
end;
$$;

-- Every 5 minutes, not every minute.
select cron.unschedule(j.jobid) from cron.job j where j.jobname = 'featured-bundle';
select cron.unschedule(j.jobid) from cron.job j where j.jobname = 'admin-dashboard';
select cron.schedule('featured-bundle', '*/5 * * * *', 'select public.featured_bundle_refresh()');
select cron.schedule('admin-dashboard', '*/5 * * * *', 'select public.admin_dashboard_refresh()');
