-- Who opened Notes, for the Admin calendar (2026-12-16).
-- One row per person, per London day, per note. An empty slug is opening
-- the Notes library itself, so someone who looks and opens nothing still
-- shows. Reopening the same note the same day does not count again.

create table if not exists public.note_opens (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  slug text not null default '',
  primary key (user_id, day, slug)
);

alter table public.note_opens enable row level security;
revoke all on public.note_opens from anon, authenticated;

create or replace function public.note_opened(slug text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  s text := left(coalesce(slug, ''), 120);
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

create or replace function public.admin_notes_daily(days integer default 180)
returns table(user_id uuid, day date, notes bigint)
language sql
stable
security definer
set search_path = public
as $$
  select o.user_id,
         o.day,
         count(*) filter (where o.slug <> '')
  from public.note_opens o
  where public.is_admin()
    and o.day > (timezone('Europe/London', now()))::date - days
  group by o.user_id, o.day
  order by o.day
$$;

revoke all on function public.admin_notes_daily(integer) from public, anon;
grant execute on function public.admin_notes_daily(integer) to authenticated;

-- The Admin page reads a snapshot. Add the notes calendar to what that
-- snapshot is built from. admin_dashboard() itself is unchanged: it
-- returns the snapshot.
create or replace function public.admin_dashboard_build(cal integer default 182)
returns jsonb language plpgsql volatile security definer set search_path to 'public' as $$
declare uid uuid;
begin
  select user_id into uid from public.admins order by user_id limit 1;
  if uid is null then return null; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  return jsonb_build_object(
    'overview',          (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_overview() x),
    'overviewDaily:30',  (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_overview_daily(30) x),
    'aiQuota',           (select to_jsonb(x) from public.admin_ai_quota() x limit 1),
    'storage',           public.admin_storage(),
    'people',            (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_people() x),
    'peopleDaily:30',    (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_people_daily(30) x),
    'peopleDaily:cal',   (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_people_daily(cal) x),
    'generatedDaily:cal',(select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_generated_daily(cal) x),
    'notesDaily:cal',    (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from public.admin_notes_daily(cal) x)
  );
end $$;
revoke all on function public.admin_dashboard_build(integer) from public, anon, authenticated;
