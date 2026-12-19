-- AI 결과는 앱에서 직접 쓰지 않고 인증된 서버 함수에서만 생성한다.
create table public.family_ai_results (
  task text not null check (task in ('interpret','quiz-review')),
  target_id uuid not null,
  family_id uuid not null references public.families(id) on delete cascade,
  source_hash text not null,
  result text not null check (char_length(result) between 1 and 600),
  model_version text not null,
  created_at timestamptz not null default now(),
  primary key (task, target_id)
);
alter table public.family_ai_results enable row level security;
revoke all on public.family_ai_results from anon, authenticated;
grant select, insert, update on public.family_ai_results to service_role;

-- 완료된 시험만 제공한다. 요청자의 가족과 참가 여부를 서버에서 확인한다.
create function public.exam_ai_context(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v public.exam_challenges%rowtype;
begin
  select * into v from public.exam_challenges where id=p_id;
  if not found or v.family_id is distinct from public.exam_family_id()
    or auth.uid() not in (v.challenger_id,v.invitee_id) then return null; end if;
  if v.status <> 'completed' or (select count(*) from public.exam_submissions where challenge_id=p_id) <> 6 then return null; end if;
  return jsonb_build_object('family_id',v.family_id,'rounds',(
    select jsonb_agg(jsonb_build_object('player',case when r.player_id=v.challenger_id then 'A' else 'B' end,
      'round',r.round_no,'question',r.prompt,'answer',r.actual_answer,'correct',s.is_correct,
      'timed_out',s.selected_index is null) order by r.player_id,r.round_no)
    from public.exam_rounds r join public.exam_submissions s using(challenge_id,player_id,round_no)
    where r.challenge_id=p_id));
end; $$;
revoke all on function public.exam_ai_context(uuid) from public;
grant execute on function public.exam_ai_context(uuid) to authenticated;
