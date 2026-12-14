-- Reported history for admins (2026-12-14): the Reported tab gets a Due /
-- Resolved switch, and this lists what has been dealt with, newest first.
-- Same shape as admin_flags, plus when it was resolved. Reports are kept
-- after resolving (0091), so the history is complete.
create or replace function public.admin_flags_resolved()
returns table(question_id integer, flags bigint, reasons text[], notes text[], last_flagged timestamptz, resolved_at timestamptz, reporters jsonb)
language sql stable security definer set search_path to 'public' as $$
  select f.question_id,
         count(*),
         array_agg(distinct f.reason),
         array_remove(array_agg(f.note order by f.created_at desc), null),
         max(f.created_at),
         max(f.resolved_at),
         jsonb_agg(
           jsonb_build_object(
             'name', nullif(btrim(p.display_name), ''),
             'email', u.email::text,
             'note', nullif(btrim(f.note), '')
           )
           order by f.created_at desc
         )
  from public.question_flags f
  left join public.profiles p on p.id = f.user_id
  left join auth.users u on u.id = f.user_id
  where public.is_admin() and f.resolved_at is not null
  group by f.question_id
  order by max(f.resolved_at) desc
  limit 300
$$;
revoke all on function public.admin_flags_resolved() from public, anon;
grant execute on function public.admin_flags_resolved() to authenticated;
