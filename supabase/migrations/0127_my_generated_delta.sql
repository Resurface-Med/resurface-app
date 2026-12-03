-- Owners of big private banks downloaded every one of their own questions on
-- every load (one ~1,800-row account ~34 times a day, ~2 MB each). The app
-- keeps them on the device already, so it now asks only for what changed:
-- rows updated since its last sync, plus the ids that exist now (so deletes
-- and decks newly served or unserved are seen), plus the server's clock.
alter table public.generated_questions add column if not exists updated_at timestamptz not null default now();

create or replace function public.tg_generated_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists generated_touch on public.generated_questions;
create trigger generated_touch before update on public.generated_questions
  for each row execute function public.tg_generated_touch();

create index if not exists generated_questions_user_updated on public.generated_questions (user_id, updated_at);

-- since null: everything (a first sync, or a periodic full one).
create or replace function public.my_generated_delta(since timestamptz default null) returns jsonb
language sql stable as $$
  with mine as (
    select g.id, g.payload, g.deck_id, g.created_at, g.updated_at
      from public.generated_questions g
     where g.user_id = (select auth.uid())
       and (g.deck_id is null or g.deck_id <> all ((select public.my_served_deck_ids())::uuid[]))
  )
  select jsonb_build_object(
    'at', now(),
    'ids', coalesce((select jsonb_agg(m.id order by m.id) from mine m), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'payload', m.payload, 'deck_id', m.deck_id, 'created_at', m.created_at) order by m.id)
                        from mine m where since is null or m.updated_at > since - interval '2 minutes'), '[]'::jsonb)
  )
$$;
revoke all on function public.my_generated_delta(timestamptz) from public, anon;
grant execute on function public.my_generated_delta(timestamptz) to authenticated;
