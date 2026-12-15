-- Reading time in the notes list (2026-12-15), for the block page's
-- course-module layout (M3): minutes per note, as the note page counts them
-- (words in the body / 200, at least 1).
create or replace function public.notes_index() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', n.id, 'slug', n.slug, 'title', n.title, 'year', n.year, 'block', n.block, 'grp', n.grp,
    'deck_id', n.deck_id, 'published', n.published,
    'mins', greatest(1, round(coalesce(array_length(regexp_split_to_array(n.body::text, '\s+'), 1), 0) / 200.0)),
    'done', exists (select 1 from study_note_done d where d.note_id = n.id and d.user_id = auth.uid())
  ) order by n.year, n.block, n.grp nulls first, n.position, n.title), '[]'::jsonb)
  from study_notes n
  where auth.uid() is not null and (n.published or public.is_admin())
$$;
