-- Notes (2026-12-14): in-depth written notes, their own list rather than a
-- copy of the deck tree, so only topics that have a note appear. Each can
-- point at the deck its questions live in, for Test yourself. Drafts are
-- seen by admins only, so a note is reviewed in the app before it's out.
-- Everything goes through the functions below; RLS on, no policies.
create table if not exists public.study_notes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  year int not null,
  block text not null,                 -- e.g. Renal
  grp text,                            -- a heading inside the block, e.g. Physiology
  deck_id uuid references public.decks(id) on delete set null,
  body jsonb not null,                 -- { key: [], sections: [{ id, title, blocks }], sources }
  published boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.study_note_done (
  user_id uuid not null references auth.users(id) on delete cascade,
  note_id uuid not null references public.study_notes(id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (user_id, note_id)
);
alter table public.study_notes enable row level security;
alter table public.study_note_done enable row level security;

-- The library: every note you can see, without its text.
create or replace function public.notes_index() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', n.id, 'slug', n.slug, 'title', n.title, 'year', n.year, 'block', n.block, 'grp', n.grp,
    'deck_id', n.deck_id, 'published', n.published,
    'done', exists (select 1 from study_note_done d where d.note_id = n.id and d.user_id = auth.uid())
  ) order by n.year, n.block, n.grp nulls first, n.position, n.title), '[]'::jsonb)
  from study_notes n
  where auth.uid() is not null and (n.published or public.is_admin())
$$;

-- One note in full.
create or replace function public.note_get(s text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', n.id, 'slug', n.slug, 'title', n.title, 'year', n.year, 'block', n.block,
    'grp', n.grp, 'deck_id', n.deck_id, 'published', n.published, 'body', n.body, 'updated_at', n.updated_at,
    'done', exists (select 1 from study_note_done d where d.note_id = n.id and d.user_id = auth.uid()))
  from study_notes n
  where n.slug = s and auth.uid() is not null and (n.published or public.is_admin())
$$;

-- Lines across every note you can see that contain the search, for the
-- library's search box. Bodies stay on the server.
create or replace function public.notes_search(q text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with seen as (
    select n.slug, n.title, n.block, s.value as sec
    from study_notes n, jsonb_array_elements(n.body -> 'sections') s
    where auth.uid() is not null and (n.published or public.is_admin()) and length(trim(q)) >= 2
  ), lines as (
    select slug, title, block, sec ->> 'title' as section, replace(l #>> '{}', '**', '') as line
    from seen, jsonb_path_query(sec -> 'blocks', 'strict $.**') l
    where jsonb_typeof(l) = 'string' and length(l #>> '{}') > 25
  )
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'title', title, 'block', block, 'section', section, 'line', line)), '[]'::jsonb)
  from (select * from lines where line ilike '%' || replace(replace(trim(q), '%', ''), '_', '') || '%' limit 40) x
$$;

-- Mark as completed, and undo.
create or replace function public.note_done_set(nid uuid, on_ boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if on_ then
    insert into study_note_done (user_id, note_id) values (auth.uid(), nid) on conflict do nothing;
  else
    delete from study_note_done where user_id = auth.uid() and note_id = nid;
  end if;
end $$;

revoke all on function public.notes_index(), public.note_get(text), public.notes_search(text), public.note_done_set(uuid, boolean) from public, anon;
grant execute on function public.notes_index(), public.note_get(text), public.notes_search(text), public.note_done_set(uuid, boolean) to authenticated;
