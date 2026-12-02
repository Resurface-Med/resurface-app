-- featured_bundle_publish 400: "DELETE requires a WHERE clause" on
-- featured_bundle_dirty (safe-update). Rebuilds never finished, so dirty
-- rows piled up and CDN mirrors stayed on old hashes.

create or replace function public.featured_bundle_refresh(force boolean default false)
returns bigint
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v bigint;
  s bigint;
  rid uuid;
  body jsonb;
begin
  select version into s from featured_bundle_store where id = 1;
  if not pg_try_advisory_xact_lock(hashtext('featured_bundle_refresh')) then
    return s;
  end if;
  select version into v from featured_meta where id = 1;

  if force or s is null then
    insert into featured_bundle_dirty (root_id, marked_at)
      select deck_id, now() from featured_decks where listed
      on conflict (root_id) do update set marked_at = excluded.marked_at;
  end if;

  if not force and not exists (select 1 from featured_bundle_dirty) then
    return coalesce(s, v);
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

  delete from featured_bundle_dirty where true;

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

  if force or s is null or not exists (select 1 from featured_bundle_store where id = 1 and body is not null) then
    insert into featured_bundle_store (id, version, body, built_at)
      values (1, v, jsonb_set(featured_bundle_compose(), '{version}', to_jsonb(v)), now())
      on conflict (id) do update
        set version = excluded.version,
            body = excluded.body,
            built_at = excluded.built_at;
  else
    update featured_bundle_store
       set version = v, built_at = now()
     where id = 1;
  end if;

  return v;
end;
$$;
