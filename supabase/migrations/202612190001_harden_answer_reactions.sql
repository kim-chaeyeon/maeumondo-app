-- 반응 수정 시에도 대상이 공개된 상대 답변인지 확인한다.
drop policy if exists "내 반응 변경" on public.answer_reactions;
create policy "내 반응 변경" on public.answer_reactions for update to authenticated
  using (actor_id = (select auth.uid()))
  with check (actor_id = (select auth.uid()) and public.is_active_family_member(family_id)
    and exists(select 1 from public.answers a
      where a.id = answer_id and a.author_id <> (select auth.uid())
        and public.both_answered(a.question_id)));
