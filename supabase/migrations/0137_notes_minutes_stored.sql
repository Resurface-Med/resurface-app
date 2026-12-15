-- 0136 worked out each note's reading time inside notes_index by splitting
-- every note's body on every call, which made the Notes list slow to load
-- (Rafil, 2026-12-15). Store it once, on write, and read the column.
alter table public.study_notes add column if not exists mins int not null default 1;

create or replace function public.tg_study_notes_mins() returns trigger
language plpgsql set search_path to 'public' as $$
begin
  new.mins := greatest(1, round(coalesce(array_length(regexp_split_to_array(new.body::text, '\s+'), 1), 0) / 200.0));
  return new;
end $$;
drop trigger if exists study_notes_mins on public.study_notes;
create trigger study_notes_mins before insert or update of body on public.study_notes
  for each row execute function public.tg_study_notes_mins();

update public.study_notes set mins = greatest(1, round(coalesce(array_length(regexp_split_to_array(body::text, '\s+'), 1), 0) / 200.0));

create or replace function public.notes_index() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', n.id, 'slug', n.slug, 'title', n.title, 'year', n.year, 'block', n.block, 'grp', n.grp,
    'deck_id', n.deck_id, 'published', n.published, 'mins', n.mins,
    'done', exists (select 1 from study_note_done d where d.note_id = n.id and d.user_id = auth.uid())
  ) order by n.year, n.block, n.grp nulls first, n.position, n.title), '[]'::jsonb)
  from study_notes n
  where auth.uid() is not null and (n.published or public.is_admin())
$$;
