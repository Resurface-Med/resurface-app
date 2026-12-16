-- note_opened failed on every call (42702). The argument is named slug, and so
-- is the column, so the insert was ambiguous and Postgres rejected it.
-- The app swallowed that error, and Admin stayed on "Nobody opened Notes."
-- The argument stays slug: the shipped app sends that name.

create or replace function public.note_opened(slug text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  s text := left(coalesce(note_opened.slug, ''), 120);
  d date := (timezone('Europe/London', now()))::date;
begin
  if auth.uid() is null then return; end if;
  insert into public.note_opens (user_id, day, slug)
  values (auth.uid(), d, s)
  on conflict (user_id, day, slug) do nothing;
end;
$$;

revoke all on function public.note_opened(text) from public, anon;
grant execute on function public.note_opened(text) to authenticated;
