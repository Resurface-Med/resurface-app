-- The database kicks the CDN sync itself (2026-12-02).
--
-- Edits made outside the app (Claude, the connector, SQL) rebuilt shards but
-- never uploaded them, so the Blob mirror waited for the daily cron. A minute
-- job now calls /api/featured-sync once a stale shard has been quiet for two
-- minutes, at most once a minute and 60 times a day. pending also returns the
-- old mirror URL so the route can delete it after stamping the new one.

create table if not exists public.featured_cdn_sync_log (
  at timestamptz not null default now()
);
alter table public.featured_cdn_sync_log enable row level security;
create index if not exists featured_cdn_sync_log_at on public.featured_cdn_sync_log (at);

create or replace function public.featured_shards_cdn_pending(lim int default 3, sync_secret text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  n int := greatest(1, least(coalesce(lim, 3), 5));
begin
  if not public.featured_cdn_sync_ok(sync_secret) then
    raise exception 'not allowed';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'root', t.root_id,
      'hash', t.hash,
      'body', t.body,
      'old_url', t.cdn_url
    )))
    from (
      select s.root_id, s.hash, s.body, s.cdn_url
        from featured_bundle_shard s
        join featured_decks f on f.deck_id = s.root_id and f.listed
       where s.cdn_url is null
          or s.cdn_hash is distinct from s.hash
       order by s.built_at desc nulls last
       limit n
    ) t
  ), '[]'::jsonb);
end;
$$;

create or replace function public.featured_cdn_autosync()
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  secret text;
begin
  delete from featured_cdn_sync_log where at < now() - interval '2 days';
  if not exists (
    select 1 from featured_bundle_shard s
      join featured_decks f on f.deck_id = s.root_id and f.listed
     where (s.cdn_url is null or s.cdn_hash is distinct from s.hash)
       and s.built_at < now() - interval '2 minutes'
  ) then
    return false;
  end if;
  if exists (select 1 from featured_cdn_sync_log where at > now() - interval '50 seconds')
     or (select count(*) from featured_cdn_sync_log where at > now() - interval '1 day') >= 60 then
    return false;
  end if;
  select value into secret from ops_config where key = 'cdn_sync_secret';
  if secret is null then
    return false;
  end if;
  insert into featured_cdn_sync_log default values;
  perform net.http_post(
    url := 'https://app.tryresurface.com/api/featured-sync',
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  return true;
end;
$$;

revoke all on function public.featured_cdn_autosync() from public, anon, authenticated;

select cron.schedule('featured-cdn-sync', '* * * * *', 'select public.featured_cdn_autosync()');
