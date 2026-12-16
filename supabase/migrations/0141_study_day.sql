-- Question time per day (2026-12-16).
--
-- profiles.study_seconds is one total for the whole account. It cannot
-- say how long someone spent on a particular day, and the days already
-- stored cannot be split. From here each slice of a question on screen
-- is added to that person's own day, the same day their answers land on.
-- The number only ever rises, and a day stops at 24 hours.

create table if not exists public.study_day (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  seconds integer not null default 0 check (seconds >= 0 and seconds <= 86400),
  primary key (user_id, day)
);

alter table public.study_day enable row level security;
revoke all on public.study_day from anon, authenticated;

-- A slice, added to the day the app was on. One call is at most five
-- minutes: the clock hands time over every 15 seconds, and a longer
-- slice is refused. The day has to be today, or the day either side of
-- it, so a clock running across midnight still lands and an old day
-- cannot be filled in.
create or replace function public.set_study_day_seconds(secs integer, on_day date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  london date := (timezone('Europe/London', now()))::date;
begin
  if auth.uid() is null or secs is null or secs < 1 or secs > 300 then
    return;
  end if;
  if on_day is null or on_day < london - 1 or on_day > london + 1 then
    return;
  end if;
  insert into public.study_day (user_id, day, seconds)
  values (auth.uid(), on_day, secs)
  on conflict (user_id, day) do update
    set seconds = least(86400, public.study_day.seconds + excluded.seconds);
end;
$$;

revoke all on function public.set_study_day_seconds(integer, date) from public, anon;
grant execute on function public.set_study_day_seconds(integer, date) to authenticated;

-- The day's answers, and how long a question was on screen. Someone with
-- time but no answer that day still appears. The window stays current_date,
-- as this list always was.
drop function if exists public.admin_people_daily(integer);

create function public.admin_people_daily(days integer default 30)
returns table(user_id uuid, day date, answers bigint, seconds integer)
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(a.user_id, s.user_id),
         coalesce(a.day, s.day),
         coalesce(a.answers, 0)::bigint,
         coalesce(s.seconds, 0)
    from (
      select t.user_id, t.day, sum(t.count) as answers
        from public.activity t
       where t.day > current_date - days
       group by t.user_id, t.day
    ) a
    full join (
      select d.user_id, d.day, d.seconds
        from public.study_day d
       where d.day > current_date - days
    ) s on s.user_id = a.user_id and s.day = a.day
   where public.is_admin()
   order by 2
$$;

revoke all on function public.admin_people_daily(integer) from public, anon;
grant execute on function public.admin_people_daily(integer) to authenticated;

-- The same slice, inside the batch the clock's writes already travel in.
create or replace function public.write_batch(ops jsonb)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare
  uid uuid := auth.uid();
  o jsonb;
  r jsonb;
  n integer := 0;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if jsonb_typeof(ops) is distinct from 'array' or jsonb_array_length(ops) > 300 then
    raise exception 'write_batch takes an array of at most 300' using errcode = '22023';
  end if;
  for o in select value from jsonb_array_elements(ops) loop
    r := o->'r';
    case o->>'k'
      when 'practice' then
        insert into practice_stats (user_id, question_id, correct, total, updated_at)
        values (uid, (r->>'question_id')::int, (r->>'correct')::int, (r->>'total')::int, now())
        on conflict (user_id, question_id) do update
          set correct = excluded.correct, total = excluded.total, updated_at = excluded.updated_at;
      when 'pick' then
        insert into option_picks (user_id, question_id, option_text, option_index)
        values (uid, (r->>'question_id')::int, r->>'option_text', (r->>'option_index')::smallint)
        on conflict (user_id, question_id) do nothing;
      when 'answer' then
        insert into answer_log (user_id, question_id, correct, ms, at)
        values (uid, (r->>'question_id')::int, (r->>'correct')::boolean, (r->>'ms')::int, (r->>'at')::timestamptz);
      when 'sr' then
        insert into sr_cards (user_id, question_id, interval, repetitions, ease_factor, lapses, due_date, interval_minutes, updated_at)
        values (uid, (r->>'question_id')::int, coalesce((r->>'interval')::int, 0), coalesce((r->>'repetitions')::int, 0),
                coalesce((r->>'ease_factor')::numeric, 2.5), coalesce((r->>'lapses')::int, 0),
                (r->>'due_date')::timestamptz, (r->>'interval_minutes')::int, now())
        on conflict (user_id, question_id) do update
          set interval = excluded.interval, repetitions = excluded.repetitions, ease_factor = excluded.ease_factor,
              lapses = excluded.lapses, due_date = excluded.due_date, interval_minutes = excluded.interval_minutes,
              updated_at = excluded.updated_at;
      when 'activity' then
        insert into activity (user_id, day, count)
        values (uid, (r->>'day')::date, (r->>'count')::int)
        on conflict (user_id, day) do update set count = excluded.count;
      when 'streak' then
        insert into streaks (user_id, current, longest, last_date, updated_at)
        values (uid, (r->>'current')::int, (r->>'longest')::int, (r->>'last_date')::date, now())
        on conflict (user_id) do update
          set current = excluded.current, longest = excluded.longest, last_date = excluded.last_date, updated_at = excluded.updated_at;
      when 'study-time' then
        if (r->>'secs')::bigint between 0 and 100000000 then
          update profiles set study_seconds = greatest(study_seconds, (r->>'secs')::bigint), updated_at = now() where id = uid;
        end if;
      when 'note-time' then
        perform public.set_note_seconds((r->>'secs')::integer);
      when 'study-day' then
        perform public.set_study_day_seconds((r->>'secs')::integer, (r->>'day')::date);
      when 'session-save' then
        insert into practice_sessions (id, user_id, label, items, idx, total, answered, correct, finished, created_at, updated_at)
        values ((r->>'id')::uuid, uid, coalesce(r->>'label', ''), coalesce(r->'items', '[]'::jsonb),
                coalesce((r->>'idx')::int, 0), coalesce((r->>'total')::int, 0), coalesce((r->>'answered')::int, 0),
                coalesce((r->>'correct')::int, 0), coalesce((r->>'finished')::boolean, false),
                coalesce((r->>'created_at')::timestamptz, now()), coalesce((r->>'updated_at')::timestamptz, now()))
        on conflict (id) do update
          set label = excluded.label, items = excluded.items, idx = excluded.idx, total = excluded.total,
              answered = excluded.answered, correct = excluded.correct, finished = excluded.finished,
              created_at = excluded.created_at, updated_at = excluded.updated_at
          where practice_sessions.user_id = uid;
      else
        raise exception 'write_batch: unknown kind %', o->>'k' using errcode = '22023';
    end case;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.write_batch(jsonb) from public, anon;
grant execute on function public.write_batch(jsonb) to authenticated;
