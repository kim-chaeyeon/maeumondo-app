-- 새 시험에 점수별 미획득 칭호를 지급한다. 기존 획득 기록은 유지한다.
create function public.assign_exam_title() returns trigger language plpgsql security definer set search_path = '' as $$
declare candidates text[]; chosen text;
begin
  candidates := case new.title
    when '추억 척척박사' then array['추억 척척박사','가족 마음 독심술사','추억 만점 수집가','우리 가족 기억왕']
    when '가족 마음 탐험가' then array['가족 마음 탐험가','다정한 기억 수집가','우리 마음 길잡이','추억 보물 사냥꾼']
    else array['마음 탐험가','첫걸음 추억 친구','다시 도전하는 마음','차곡차곡 가족 탐험대'] end;
  select c.title into chosen from unnest(candidates) with ordinality c(title,n)
  where not exists(select 1 from public.exam_titles t where t.user_id=new.user_id and t.family_id=new.family_id and t.title=c.title)
  order by c.n limit 1;
  new.title := coalesce(chosen,candidates[1]);
  return new;
end; $$;
revoke all on function public.assign_exam_title() from public;
create trigger assign_exam_title before insert on public.exam_titles for each row execute function public.assign_exam_title();

create table public.exam_title_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  primary key(user_id,family_id)
);
alter table public.exam_title_preferences enable row level security;
revoke all on public.exam_title_preferences from anon,authenticated;
create function public.exam_selected_title() returns text language sql stable security definer set search_path='' as $$
  select title from public.exam_title_preferences where user_id=auth.uid() and family_id=public.exam_family_id();
$$;
create function public.exam_select_title(p_title text) returns void language plpgsql security definer set search_path='' as $$
declare f uuid := public.exam_family_id();
begin
  if not exists(select 1 from public.exam_titles where user_id=auth.uid() and family_id=f and title=p_title) then raise exception 'TITLE_NOT_EARNED'; end if;
  insert into public.exam_title_preferences(user_id,family_id,title) values(auth.uid(),f,p_title)
  on conflict(user_id,family_id) do update set title=excluded.title;
end; $$;
revoke all on function public.exam_selected_title(), public.exam_select_title(text) from public;
grant execute on function public.exam_selected_title(), public.exam_select_title(text) to authenticated;

create or replace function public.exam_state() returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_family uuid := public.exam_family_id(); v public.exam_challenges%rowtype; v_round public.exam_rounds%rowtype; v_my_count integer; v_partner_count integer; v_mine integer; v_partner integer;
begin
  if v_family is null then raise exception 'FAMILY_NOT_CONNECTED'; end if;
  update public.exam_challenges set status='expired' where family_id=v_family and status='pending' and expires_at<=now();
  select * into v from public.exam_challenges where family_id=v_family order by created_at desc limit 1;
  if not found or v.status in ('cancelled','declined','expired') then
    return jsonb_build_object('status',case when v.id is null then 'idle' else v.status end,'tickets',public.exam_tickets(v_family),'completed_questions',
      (select count(*) from public.daily_questions q where q.family_id=v_family and (select count(*) from public.answers a where a.question_id=q.id)=2));
  end if;
  if v.status='pending' then return jsonb_build_object('status','pending','id',v.id,'mine',v.challenger_id=auth.uid(),'expires_at',v.expires_at); end if;
  select count(*) into v_my_count from public.exam_submissions where challenge_id=v.id and player_id=auth.uid();
  if v_my_count=3 then
    select count(*) into v_partner_count from public.exam_submissions where challenge_id=v.id and player_id<>auth.uid();
    select count(*) into v_mine from public.exam_submissions where challenge_id=v.id and player_id=auth.uid() and is_correct;
    select count(*) into v_partner from public.exam_submissions where challenge_id=v.id and player_id<>auth.uid() and is_correct;
    return jsonb_build_object('status',case when v_partner_count=3 then 'completed' else 'waiting_result' end,
      'id',v.id,'tickets',public.exam_tickets(v_family),'my_score',v_mine,'partner_score',v_partner,'title',coalesce((select t.title from public.exam_titles t where t.challenge_id=v.id and t.user_id=auth.uid()), '마음 탐험가'));
  end if;
  select * into v_round from public.exam_rounds r where r.challenge_id=v.id and r.player_id=auth.uid()
    and not exists(select 1 from public.exam_submissions s where s.challenge_id=r.challenge_id and s.player_id=r.player_id and s.round_no=r.round_no)
    order by r.round_no limit 1 for update;
  if v_round.started_at is null then update public.exam_rounds set started_at=now() where challenge_id=v.id and player_id=auth.uid() and round_no=v_round.round_no returning * into v_round; end if;
  return jsonb_build_object('status','playing','id',v.id,'round',v_round.round_no,'prompt',v_round.prompt,
    'options',v_round.options,'deadline',v_round.started_at+interval '20 seconds');
end; $$;
