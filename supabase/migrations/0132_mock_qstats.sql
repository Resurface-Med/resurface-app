-- Mock results (2026-12-14): the share of the year who got each question
-- right, as UWorld shows it ("% others correct"), on the results screen
-- straight after handing in and when it's opened again later. The review
-- also gets how the year did, which it lacked.

-- Fraction of all attempts that got each question right, in paper order.
create or replace function public.mock_qstats(pid uuid) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with qs as (
    select (row_number() over (order by position) - 1)::int as i, (payload ->> 'ans')::int as ans
    from mock_questions where paper_id = pid
  )
  select coalesce(jsonb_agg((
    select avg(case when jsonb_typeof(a.answers -> qs.i) = 'number' and (a.answers ->> qs.i)::int = qs.ans then 1.0 else 0.0 end)
    from mock_attempts a where a.paper_id = pid
  ) order by qs.i), '[]'::jsonb)
  from qs
$$;
revoke all on function public.mock_qstats(uuid) from public, anon, authenticated;

create or replace function public.mock_submit(pid uuid, picks jsonb, secs int) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  qs jsonb; n int; right_n int := 0; i int; pick jsonb;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from mock_papers where id = pid and (published or public.is_admin())) then
    raise exception 'no such paper';
  end if;
  select coalesce(jsonb_agg(q.payload order by q.position), '[]'::jsonb) into qs from mock_questions q where q.paper_id = pid;
  n := jsonb_array_length(qs);
  for i in 0 .. n - 1 loop
    pick := picks -> i;
    if pick is not null and jsonb_typeof(pick) = 'number' and (pick)::int = (qs -> i ->> 'ans')::int then
      right_n := right_n + 1;
    end if;
  end loop;
  insert into mock_attempts (user_id, paper_id, answers, correct, total, seconds)
    values (auth.uid(), pid, picks, right_n, n, secs);
  return jsonb_build_object('correct', right_n, 'total', n, 'questions', qs, 'qstats', public.mock_qstats(pid),
    'cohort', (select jsonb_build_object('n', count(distinct a.user_id), 'mean', avg(a.correct::float / nullif(a.total, 0)),
                                         'below', avg(case when a.correct < right_n then 1.0 else 0.0 end))
                 from mock_attempts a where a.paper_id = pid));
end $$;

create or replace function public.mock_review(pid uuid) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('correct', a.correct, 'total', a.total, 'seconds', a.seconds, 'answers', a.answers,
    'submitted_at', a.submitted_at,
    'questions', (select coalesce(jsonb_agg(q.payload order by q.position), '[]'::jsonb) from mock_questions q where q.paper_id = pid),
    'qstats', public.mock_qstats(pid),
    'cohort', (select jsonb_build_object('n', count(distinct b.user_id), 'mean', avg(b.correct::float / nullif(b.total, 0)),
                                         'below', avg(case when b.correct < a.correct then 1.0 else 0.0 end))
                 from mock_attempts b where b.paper_id = pid))
  from mock_attempts a
  where a.paper_id = pid and a.user_id = auth.uid()
  order by a.submitted_at desc limit 1
$$;
