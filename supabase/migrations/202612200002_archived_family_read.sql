-- Closed family membership remains a read-only archive for each former member.
create or replace function public.get_archived_family() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('family_id',f.id,'status',f.status,'role',m.role,
 'nickname_for_partner',m.nickname_for_partner,'partner_role',null,'partner_nickname_for_me',null)
 from public.family_members m join public.families f on f.id=m.family_id
 where m.user_id=auth.uid() and f.status='closed'
 order by f.closed_at desc nulls last limit 1;
$$;
revoke all on function public.get_archived_family() from public;
grant execute on function public.get_archived_family() to authenticated;
create or replace function public.can_read_family_archive(p_family uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.family_members m join public.families f on f.id=m.family_id
 where m.user_id=auth.uid() and m.family_id=p_family and f.status='closed');
$$;
revoke all on function public.can_read_family_archive(uuid) from public;
grant execute on function public.can_read_family_archive(uuid) to authenticated;
create or replace function public.archive_answer_visible(p_question uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select count(*)=2 from public.answers where question_id=p_question;
$$;
revoke all on function public.archive_answer_visible(uuid) from public;
grant execute on function public.archive_answer_visible(uuid) to authenticated;
create policy "보관 질문 조회" on public.daily_questions for select to authenticated using(public.can_read_family_archive(family_id));
create policy "보관 답변 조회" on public.answers for select to authenticated using(public.can_read_family_archive(family_id) and (author_id=auth.uid() or public.archive_answer_visible(question_id)));
create policy "보관 사진 조회" on public.answer_media for select to authenticated using(public.can_read_family_archive(family_id) and exists(select 1 from public.answers a where a.id=answer_id));
create policy "보관 반응 조회" on public.answer_reactions for select to authenticated using(public.can_read_family_archive(family_id) and exists(select 1 from public.answers a where a.id=answer_id));
create policy "보관 댓글 조회" on public.answer_comments for select to authenticated using(public.can_read_family_archive(family_id) and exists(select 1 from public.answers a where a.id=answer_id));
create policy "보관 파일 조회" on storage.objects for select to authenticated using(bucket_id='answer-media' and exists(select 1 from public.answer_media m where m.storage_path=name and public.can_read_family_archive(m.family_id)));
