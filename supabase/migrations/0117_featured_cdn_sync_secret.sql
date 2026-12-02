-- Cron can stamp CDN mirrors without a service_role key (2026-12-02).
--
-- ops_config holds a shared secret (same value as Vercel CRON_SECRET). RLS is
-- on with no policies, so only SECURITY DEFINER functions can read it. The
-- pending/stamp RPCs accept an optional sync_secret; admin JWT and
-- service_role still work without it.

create table if not exists public.ops_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.ops_config enable row level security;

create or replace function public.featured_cdn_sync_ok(sync_secret text)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(public.is_admin(), false)
      or coalesce(auth.role() = 'service_role', false)
      or (
        sync_secret is not null
        and length(sync_secret) >= 16
        and exists (
          select 1 from public.ops_config c
           where c.key = 'cdn_sync_secret' and c.value = sync_secret
        )
      );
$$;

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
    select jsonb_agg(jsonb_build_object(
      'root', t.root_id,
      'hash', t.hash,
      'body', t.body
    ))
    from (
      select s.root_id, s.hash, s.body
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

/* Drop the one-arg overload from 0116 so callers use the two-arg form. */
drop function if exists public.featured_shards_cdn_pending(int);

grant execute on function public.featured_shards_cdn_pending(int, text) to anon, authenticated;

create or replace function public.featured_shard_cdn_set(root uuid, url text, want_hash text, sync_secret text default null)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not public.featured_cdn_sync_ok(sync_secret) then
    raise exception 'not allowed';
  end if;
  if root is null or want_hash is null or url is null or length(url) < 12 or length(url) > 2048 then
    raise exception 'bad args';
  end if;
  if url !~ '^https://[a-z0-9.-]+\.(public\.)?blob\.vercel-storage\.com/' then
    raise exception 'bad url';
  end if;
  update public.featured_bundle_shard
     set cdn_url = url,
         cdn_hash = want_hash
   where root_id = root
     and hash = want_hash;
  return found;
end;
$$;

drop function if exists public.featured_shard_cdn_set(uuid, text, text);

grant execute on function public.featured_shard_cdn_set(uuid, text, text, text) to anon, authenticated;
