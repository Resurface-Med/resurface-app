-- Reporting a mistake in a note (2026-12-15).
--
-- Notes are written for students, not by a clinician, so a student who spots
-- something wrong needs a way to say so before launch. A report names the
-- note, and the line if they picked one (from the menu over a selected or
-- tapped line), with a reason and optional words. It reaches Rafil's phone
-- like a question report does, and lists in Admin under Reported, Notes.
-- RLS on, no policies: everything goes through the functions below.
create table if not exists public.study_note_reports (
  id bigint generated always as identity primary key,
  note_id uuid not null references public.study_notes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('wrong', 'unclear', 'typo', 'other')),
  passage text,                -- the line they picked, if any
  section text,                -- that line's section title
  note text,                   -- their own words
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.study_note_reports enable row level security;
create index if not exists study_note_reports_open on public.study_note_reports (created_at desc) where resolved_at is null;

create or replace function public.note_report(nid uuid, reason_ text, passage_ text default null, section_ text default null, note_ text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from study_notes n where n.id = nid and (n.published or public.is_admin())) then
    raise exception 'That note is not available';
  end if;
  -- A cap, so a stuck button or a bored hand can't flood Admin.
  if (select count(*) from study_note_reports r where r.user_id = auth.uid() and r.created_at > now() - interval '1 day') >= 30 then
    raise exception 'That is a lot of reports for one day. Try again tomorrow.';
  end if;
  insert into study_note_reports (note_id, user_id, reason, passage, section, note)
  values (nid, auth.uid(), reason_, left(nullif(btrim(passage_), ''), 600), left(nullif(btrim(section_), ''), 120), left(nullif(btrim(note_), ''), 500));
end $$;

-- Open reports, newest first, for Admin.
create or replace function public.admin_note_reports()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'slug', n.slug, 'title', n.title, 'block', n.block, 'year', n.year,
    'reason', r.reason, 'passage', r.passage, 'section', r.section, 'note', r.note,
    'created_at', r.created_at, 'name', nullif(btrim(p.display_name), '')
  ) order by r.created_at desc), '[]'::jsonb)
  from study_note_reports r
  join study_notes n on n.id = r.note_id
  left join profiles p on p.id = r.user_id
  where public.is_admin() and r.resolved_at is null
$$;

create or replace function public.admin_note_report_resolve(rid bigint)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update study_note_reports set resolved_at = now() where id = rid;
end $$;

-- A phone alert for each new report, as for questions (0107).
create or replace function public.tg_admin_alert_note_report()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare t text; line text;
begin
  select n.title into t from study_notes n where n.id = new.note_id;
  line := coalesce(new.passage, new.note, '');
  if length(line) > 90 then line := left(line, 88) || '…'; end if;
  perform public.admin_alert_send(
    'Note reported',
    coalesce(t, 'A note') || case when line <> '' then ' · “' || line || '”' else '' end,
    '/?view=admin&tab=flags');
  return new;
end $$;
revoke all on function public.tg_admin_alert_note_report() from public, anon, authenticated;
drop trigger if exists admin_alert_note_report on public.study_note_reports;
create trigger admin_alert_note_report after insert on public.study_note_reports
  for each row execute function public.tg_admin_alert_note_report();

revoke all on function public.note_report(uuid, text, text, text, text), public.admin_note_reports(), public.admin_note_report_resolve(bigint) from public, anon;
grant execute on function public.note_report(uuid, text, text, text, text), public.admin_note_reports(), public.admin_note_report_resolve(bigint) to authenticated;
