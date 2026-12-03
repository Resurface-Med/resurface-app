-- my_generated was SECURITY DEFINER with its own search_path, so Postgres could
-- not inline it: every page PostgREST asked for re-ran it, stored every row in a
-- tuplestore, sorted and spilled to disk (~22 GB of temp writes in 11 days, the
-- biggest Disk IO consumer). Owners of big banks hit the 29 s timeout and the
-- app then fell back to downloading every one of their questions.
-- Now: the privileged part (which decks the bundle already serves) is a small
-- definer helper returning an array; my_generated itself is plain inlinable SQL
-- under RLS, so ORDER BY/LIMIT apply to the table directly.
create or replace function public.my_served_deck_ids() returns uuid[]
language sql stable security definer set search_path = public as $$
  with recursive served as (
    select f.deck_id as id
      from featured_decks f join decks d on d.id = f.deck_id
     where d.owner_id = auth.uid() and f.listed and f.owner_sees
       and not exists (select 1 from featured_hidden h where h.user_id = auth.uid() and h.deck_id = f.deck_id)
    union
    select c.id from decks c join served s on c.parent_id = s.id
  )
  select coalesce(array_agg(id), '{}') from served
$$;
revoke all on function public.my_served_deck_ids() from public, anon;
grant execute on function public.my_served_deck_ids() to authenticated;

create or replace function public.my_generated() returns setof public.generated_questions
language sql stable as $$
  select g.* from public.generated_questions g
   where g.user_id = (select auth.uid())
     and (g.deck_id is null or g.deck_id <> all ((select public.my_served_deck_ids())::uuid[]))
$$;

drop function if exists public.my_generated_v2();
analyze public.generated_questions;
