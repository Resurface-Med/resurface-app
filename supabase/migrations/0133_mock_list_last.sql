-- Mocks list cards (2026-12-14) show when you last sat each paper. The year
-- average is no longer shown on the list, so the cohort figures go.
create or replace function public.mock_list() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'title', p.title, 'year', p.year, 'minutes', p.minutes,
    'published', p.published,
    'questions', (select count(*) from mock_questions q where q.paper_id = p.id),
    'attempts', (select count(*) from mock_attempts a where a.paper_id = p.id and a.user_id = auth.uid()),
    'best', (select max(a.correct::float / nullif(a.total, 0)) from mock_attempts a where a.paper_id = p.id and a.user_id = auth.uid()),
    'last_at', (select max(a.submitted_at) from mock_attempts a where a.paper_id = p.id and a.user_id = auth.uid())
  ) order by p.year, p.position, p.created_at), '[]'::jsonb)
  from mock_papers p
  where auth.uid() is not null and (p.published or public.is_admin())
$$;
