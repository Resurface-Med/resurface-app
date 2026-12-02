-- Featured shards mirrored to a CDN (Vercel Blob), dual-read safe (2026-12-02).
--
-- Postgres remains the source of truth (body + hash). cdn_url / cdn_hash are a
-- disposable mirror: featured_parts only exposes url when the stamp matches the
-- live hash. Clients try the URL first and fall back to /api/featured → RPC.
-- Rollback is nulling the columns or stopping the sync writer.

alter table public.featured_bundle_shard
  add column if not exists cdn_url text,
  add column if not exists cdn_hash text;

/* Listed shards with a CDN URL only when the stamp still matches the body. */
create or replace function public.featured_parts()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(
    jsonb_strip_nulls(jsonb_build_object(
      'root', f.deck_id,
      'hash', s.hash,
      'url', case
        when s.cdn_url is not null and s.cdn_hash is not distinct from s.hash
        then s.cdn_url
      end
    ))
    order by f.position, f.deck_id
  ), '[]'::jsonb)
    from featured_decks f join featured_bundle_shard s on s.root_id = f.deck_id
   where f.listed
$$;

grant execute on function public.featured_parts() to anon, authenticated;

/* Admin or service_role only: shards whose mirror is missing or stale. */
create or replace function public.featured_shards_cdn_pending(lim int default 3)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  n int := greatest(1, least(coalesce(lim, 3), 5));
begin
  if not (public.is_admin() or auth.role() = 'service_role') then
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

grant execute on function public.featured_shards_cdn_pending(int) to authenticated;

/* Stamp a mirror URL after upload. Refuses a stale hash (rebuild raced). */
create or replace function public.featured_shard_cdn_set(root uuid, url text, want_hash text)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not (public.is_admin() or auth.role() = 'service_role') then
    raise exception 'not allowed';
  end if;
  if root is null or want_hash is null or url is null or length(url) < 12 or length(url) > 2048 then
    raise exception 'bad args';
  end if;
  /* Only Vercel Blob public hosts — clients fetch these URLs directly. */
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

grant execute on function public.featured_shard_cdn_set(uuid, text, text) to authenticated;
