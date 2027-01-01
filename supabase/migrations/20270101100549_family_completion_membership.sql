-- Family completion helpers must authorize the caller as well as count answers.
-- Preserve exact-two completion and existing policy callers. No row changes.
create or replace function public.both_answered(p_question_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.answers a where a.question_id = p_question_id) = 2
    and exists (
      select 1 from public.daily_questions q
      join public.families f on f.id = q.family_id
      join public.family_members m on m.family_id = f.id
      where q.id = p_question_id and f.status = 'connected'
        and m.user_id = (select auth.uid()) and m.left_at is null
    );
$$;
create or replace function public.archive_answer_visible(p_question uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.answers a where a.question_id = p_question) = 2
    and exists (
      select 1 from public.daily_questions q
      join public.families f on f.id = q.family_id
      join public.family_members m on m.family_id = f.id
      where q.id = p_question and f.status = 'closed'
        and m.user_id = (select auth.uid())
    );
$$;
-- CREATE OR REPLACE preserves existing owner/EXECUTE grants. No grant expansion.
