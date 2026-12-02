-- P0 scale guards (2026-12-02).
--
-- 1. Admin publish rebuilds dirty shards only (not every root + full compose).
-- 2. Edits mark the affected featured root dirty.
-- 3. Cron debounce never stalls pending dirty rows.
-- 4. Admin dashboard snapshot accepted for 10 minutes (cron is */5).
-- 5. my_ai_generations_today for durable daily generate caps.

create table if not exists public.featured_bundle_dirty (
  root_id uuid primary key references public.decks(id) on delete cascade,
  marked_at timestamptz not null default now()
);

create or replace function public.mark_featured_dirty(deck uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare rid uuid;
begin
  if deck is null then return; end if;
  rid := public.featured_root_of(deck);
  if rid is null then return; end if;
  insert into public.featured_bundle_dirty (root_id, marked_at)
    values (rid, now())
    on conflict (root_id) do update set marked_at = excluded.marked_at;
end;
$$;

create or replace function public.bump_featured_version()
returns void
language sql
security definer
set search_path to 'public'
as $$
  update featured_meta set version = version + 1, changed_at = now() where id = 1;
$$;

create or replace function public.tg_featured_decks()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.featured_bundle_dirty (root_id, marked_at)
    select deck_id, now() from public.featured_decks where listed
    on conflict (root_id) do update set marked_at = excluded.marked_at;
  perform public.bump_featured_version();
  return null;
end;
$$;

create or replace function public.tg_featured_questions()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if tg_op <> 'INSERT' then perform public.mark_featured_dirty(old.deck_id); end if;
  if tg_op <> 'DELETE' then perform public.mark_featured_dirty(new.deck_id); end if;
  if (tg_op <> 'INSERT' and public.in_featured_tree(old.deck_id))
     or (tg_op <> 'DELETE' and public.in_featured_tree(new.deck_id)) then
    perform public.bump_featured_version();
  end if;
  return null;
end;
$$;

create or replace function public.tg_featured_deck_rows()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if tg_op <> 'INSERT' then
    perform public.mark_featured_dirty(old.id);
    perform public.mark_featured_dirty(old.parent_id);
  end if;
  if tg_op <> 'DELETE' then
    perform public.mark_featured_dirty(new.id);
    perform public.mark_featured_dirty(new.parent_id);
  end if;
  if (tg_op <> 'INSERT' and (exists (select 1 from featured_decks where deck_id = old.id) or public.in_featured_tree(old.parent_id)))
     or (tg_op <> 'DELETE' and (exists (select 1 from featured_decks where deck_id = new.id) or public.in_featured_tree(new.parent_id))) then
    perform public.bump_featured_version();
  end if;
  return null;
end;
$$;

-- Dirty shards only on normal refresh; full compose only when force / empty store.
-- Never skip when dirty rows are waiting (0111 debounce bug).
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

  /* Bump the store's version so clients notice, without rewriting the ~5 MB
     legacy body unless force / empty. Phones read shards. */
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

/* Admin publish: dirty shards only, never force-all. */
create or replace function public.featured_bundle_publish()
returns bigint
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  perform set_config('statement_timeout', '120s', true);
  return public.featured_bundle_refresh(false);
end;
$$;

/* Prefer meta version so shard-only publishes are visible immediately. */
create or replace function public.featured_version()
returns bigint
language sql
stable
security definer
set search_path to 'public'
as $$
  select version from featured_meta where id = 1;
$$;

/* Snapshot for 10 minutes — cron writes every 5. */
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
  select s.body into snap from public.admin_dashboard_snapshot s
   where s.id = 1 and s.cal = admin_dashboard.cal and s.built_at > now() - interval '10 minutes';
  if snap is null then
    snap := jsonb_build_object(
      'overview',          (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_overview() x),
      'overviewDaily:30',  (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_overview_daily(30) x),
      'aiQuota',           (select to_jsonb(x) from public.admin_ai_quota() x limit 1),
      'storage',           public.admin_storage(),
      'people',            (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_people() x),
      'peopleDaily:30',    (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_people_daily(30) x),
      'peopleDaily:cal',   (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_people_daily(admin_dashboard.cal) x),
      'generatedDaily:cal',(select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_generated_daily(admin_dashboard.cal) x)
    );
  end if;
  return snap || jsonb_build_object(
    'flags', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_flags() x),
    'builtAt', (select s.built_at from public.admin_dashboard_snapshot s where s.id = 1)
  );
end;
$$;

/* Durable generate count for Europe/London day (matches admin_ai_calls). */
create or replace function public.my_ai_generations_today()
returns integer
language sql
stable
security definer
set search_path to 'public'
as $$
  select count(*)::integer
    from public.ai_usage
   where user_id = auth.uid()
     and kind = 'generate'
     and created_at >= ((timezone('Europe/London', now()))::date::timestamp at time zone 'Europe/London');
$$;

revoke all on function public.mark_featured_dirty(uuid) from public, anon, authenticated;
revoke all on function public.my_ai_generations_today() from public, anon;
grant execute on function public.my_ai_generations_today() to authenticated;
