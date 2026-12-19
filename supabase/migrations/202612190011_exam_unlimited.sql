-- 문답 5개 완료 이후 도전권을 소모하지 않는다. 기존 클라이언트 호환 필드는 0/1 자격 값으로 유지한다.
create or replace function public.exam_tickets(p_family uuid) returns integer language sql stable security definer set search_path = '' as $$
  select case when count(*) >= 5 then 1 else 0 end
  from public.daily_questions q where q.family_id=p_family
  and (select count(*) from public.answers a where a.question_id=q.id)=2;
$$;
revoke all on function public.exam_tickets(uuid) from public;
