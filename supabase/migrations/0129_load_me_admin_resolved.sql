-- Two more requests that every load sent on its own (is_admin and
-- my_resolved_reports, ~550 a day with their CORS preflights) now come back
-- inside load_me. Each request is a Supabase log line, and log ingestion was
-- still ~38 MB a day against the free plan's ~33 (2026-12-04).
create or replace function public.load_me() returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'practice', coalesce((select jsonb_agg(jsonb_build_object('question_id', x.question_id, 'correct', x.correct, 'total', x.total) order by x.question_id)
                            from public.practice_stats x where x.user_id = (select auth.uid())), '[]'),
    'sr', coalesce((select jsonb_agg(to_jsonb(x) order by x.question_id) from public.sr_cards x where x.user_id = (select auth.uid())), '[]'),
    'bookmarks', coalesce((select jsonb_agg(jsonb_build_object('question_id', x.question_id) order by x.question_id)
                             from public.bookmarks x where x.user_id = (select auth.uid())), '[]'),
    'activity', coalesce((select jsonb_agg(jsonb_build_object('day', x.day, 'count', x.count) order by x.day)
                            from public.activity x where x.user_id = (select auth.uid())), '[]'),
    'streak', (select to_jsonb(x) from public.streaks x where x.user_id = (select auth.uid())),
    'profile', (select to_jsonb(x) from public.profiles x where x.id = (select auth.uid())),
    'edits', coalesce((select jsonb_agg(jsonb_build_object('question_id', x.question_id, 'payload', x.payload) order by x.question_id)
                         from public.question_edits x where x.user_id = (select auth.uid())), '[]'),
    'decks', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'parent_id', x.parent_id, 'position', x.position,
                                                           'share_code', x.share_code, 'created_at', x.created_at, 'shelf', x.shelf) order by x.id)
                         from public.decks x), '[]'),
    'announcements', coalesce((select jsonb_agg(a) from (
                         select jsonb_build_object('id', x.id, 'created_at', x.created_at, 'published_at', x.published_at, 'title', x.title,
                                                   'body', x.body, 'tag', x.tag, 'image_url', x.image_url, 'welcome', x.welcome) a
                           from public.announcements x
                          order by x.published_at desc nulls first, x.created_at desc limit 50) y), '[]'),
    'sessions', coalesce((select jsonb_agg(s) from (
                         select jsonb_build_object('id', x.id, 'label', x.label, 'items', x.items, 'idx', x.idx, 'total', x.total,
                                                   'answered', x.answered, 'correct', x.correct, 'finished', x.finished,
                                                   'created_at', x.created_at, 'updated_at', x.updated_at) s
                           from public.practice_sessions x
                          order by x.updated_at desc limit 50) y), '[]'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('question_id', x.question_id, 'body', x.body, 'updated_at', x.updated_at) order by x.question_id)
                         from public.question_notes x where x.user_id = (select auth.uid())), '[]'),
    'admin', public.is_admin(),
    'resolved', coalesce((select jsonb_agg(jsonb_build_object('question_id', r.question_id, 'reason', r.reason, 'stem', r.stem))
                            from public.my_resolved_reports() r), '[]')
  )
  where (select auth.uid()) is not null
$$;
revoke all on function public.load_me() from public, anon;
grant execute on function public.load_me() to authenticated;
