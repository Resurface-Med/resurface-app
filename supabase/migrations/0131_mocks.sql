-- Mocks (2026-12-14): full timed papers in the style of the real ARU SBA
-- mocks. Their questions live here, not in generated_questions, so they
-- never turn up in Study and stay unseen until the paper is sat. Everything
-- goes through the functions below; the tables have RLS on and no policies.
create table if not exists public.mock_papers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  year int not null,
  minutes int not null default 60,
  position int not null default 0,
  published boolean not null default false,   -- only admins see unpublished papers
  created_at timestamptz not null default now()
);
create table if not exists public.mock_questions (
  paper_id uuid not null references public.mock_papers(id) on delete cascade,
  position int not null,
  payload jsonb not null,                      -- the usual question payload
  primary key (paper_id, position)
);
create table if not exists public.mock_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  paper_id uuid not null references public.mock_papers(id) on delete cascade,
  answers jsonb not null,                      -- the option index picked per position, null for blank
  correct int not null,
  total int not null,
  seconds int,
  submitted_at timestamptz not null default now()
);
create index if not exists mock_attempts_user on public.mock_attempts (user_id, paper_id);
alter table public.mock_papers enable row level security;
alter table public.mock_questions enable row level security;
alter table public.mock_attempts enable row level security;

-- The papers you can sit, with your best score and how many times you have.
create or replace function public.mock_list() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'title', p.title, 'year', p.year, 'minutes', p.minutes,
    'published', p.published,
    'questions', (select count(*) from mock_questions q where q.paper_id = p.id),
    'attempts', (select count(*) from mock_attempts a where a.paper_id = p.id and a.user_id = auth.uid()),
    'best', (select max(a.correct::float / nullif(a.total, 0)) from mock_attempts a where a.paper_id = p.id and a.user_id = auth.uid()),
    'cohort', (select jsonb_build_object('n', count(distinct a.user_id), 'mean', avg(a.correct::float / nullif(a.total, 0)))
                 from mock_attempts a where a.paper_id = p.id)
  ) order by p.year, p.position, p.created_at), '[]'::jsonb)
  from mock_papers p
  where auth.uid() is not null and (p.published or public.is_admin())
$$;

-- A paper to sit: the questions without their answers or explanations.
create or replace function public.mock_paper(pid uuid) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'id', p.id, 'title', p.title, 'year', p.year, 'minutes', p.minutes,
    'questions', coalesce((select jsonb_agg(q.payload - 'ans' - 'exp' - 'optExp' - 'topic' - 'hl' order by q.position)
                           from mock_questions q where q.paper_id = p.id), '[]'::jsonb))
  from mock_papers p
  where p.id = pid and auth.uid() is not null and (p.published or public.is_admin())
$$;

-- Hand a paper in: marks it, keeps the attempt, and returns the full
-- questions with answers for the review, plus how others did.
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
  return jsonb_build_object('correct', right_n, 'total', n, 'questions', qs,
    'cohort', (select jsonb_build_object('n', count(distinct a.user_id), 'mean', avg(a.correct::float / nullif(a.total, 0)),
                                         'below', avg(case when a.correct < right_n then 1.0 else 0.0 end))
                 from mock_attempts a where a.paper_id = pid));
end $$;

-- Your latest attempt at a paper, with the answers, to review it later.
create or replace function public.mock_review(pid uuid) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('correct', a.correct, 'total', a.total, 'seconds', a.seconds, 'answers', a.answers,
    'submitted_at', a.submitted_at,
    'questions', (select coalesce(jsonb_agg(q.payload order by q.position), '[]'::jsonb) from mock_questions q where q.paper_id = pid))
  from mock_attempts a
  where a.paper_id = pid and a.user_id = auth.uid()
  order by a.submitted_at desc limit 1
$$;

revoke all on function public.mock_list(), public.mock_paper(uuid), public.mock_submit(uuid, jsonb, int), public.mock_review(uuid) from public, anon;
grant execute on function public.mock_list(), public.mock_paper(uuid), public.mock_submit(uuid, jsonb, int), public.mock_review(uuid) to authenticated;
