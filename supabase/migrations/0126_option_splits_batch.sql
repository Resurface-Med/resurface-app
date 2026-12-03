-- option_split was asked once per question shown: ~2,400 requests a day, each
-- a Supabase log line (log ingestion over the free plan's 1 GB). The app now
-- asks for the next questions of a session together. Same rules as
-- option_split: only picks whose text is still an option, nothing below 10.
create or replace function public.option_splits(qids integer[])
returns table(qid integer, option_text text, n integer)
language sql stable security definer set search_path = public as $$
  with q as (
    select g.id + 1000000 as qid, g.payload->'opts' as opts
      from public.generated_questions g
     where g.id = any (select unnest(qids[1:30]) - 1000000)
  ),
  picks as (
    select p.question_id as qid, p.option_text
      from public.option_picks p join q on q.qid = p.question_id
     where p.option_text is not null and q.opts ? p.option_text
       and auth.uid() is not null
  ),
  enough as (select picks.qid from picks group by picks.qid having count(*) >= 10)
  select picks.qid, picks.option_text, count(*)::integer
    from picks join enough using (qid)
   group by picks.qid, picks.option_text
$$;
revoke all on function public.option_splits(integer[]) from public, anon;
grant execute on function public.option_splits(integer[]) to authenticated;
