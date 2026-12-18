-- 9단계: 5개의 함께 끝낸 문답마다 1장의 시험 티켓을 얻는다.
-- 문제와 정답은 비공개 테이블에 보관하고 모든 접근은 검증된 RPC만 허용한다.
create table public.exam_challenges (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  challenger_id uuid not null references auth.users(id),
  invitee_id uuid not null references auth.users(id),
  status text not null default 'pending' check (status in ('pending','active','completed','cancelled','declined','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  accepted_at timestamptz,
  completed_at timestamptz,
  check (challenger_id <> invitee_id)
);
create unique index exam_one_open_family on public.exam_challenges(family_id) where status in ('pending','active');
create table public.exam_rounds (
  challenge_id uuid not null references public.exam_challenges(id) on delete cascade,
  player_id uuid not null references auth.users(id),
  round_no integer not null check (round_no between 1 and 3),
  prompt text not null,
  options text[] not null,
  correct_index integer not null check (correct_index between 0 and 3),
  actual_answer text not null,
  started_at timestamptz,
  primary key (challenge_id, player_id, round_no),
  check (array_length(options, 1) = 4)
);
create table public.exam_submissions (
  challenge_id uuid not null,
  player_id uuid not null,
  round_no integer not null,
  selected_index integer check (selected_index between 0 and 3),
  is_correct boolean not null,
  submitted_at timestamptz not null default now(),
  primary key (challenge_id, player_id, round_no),
  foreign key (challenge_id, player_id, round_no) references public.exam_rounds(challenge_id, player_id, round_no) on delete cascade
);
create table public.exam_titles (
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  challenge_id uuid not null references public.exam_challenges(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);
alter table public.exam_challenges enable row level security;
alter table public.exam_rounds enable row level security;
alter table public.exam_submissions enable row level security;
alter table public.exam_titles enable row level security;
revoke all on public.exam_challenges, public.exam_rounds, public.exam_submissions, public.exam_titles from anon, authenticated;

create function public.exam_family_id() returns uuid language sql stable security definer set search_path = '' as $$
  select m.family_id from public.family_members m join public.families f on f.id=m.family_id
  where m.user_id=(select auth.uid()) and m.left_at is null and f.status='connected' limit 1;
$$;
revoke all on function public.exam_family_id() from public;
grant execute on function public.exam_family_id() to authenticated;

create function public.exam_tickets(p_family uuid) returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0,
    (select count(*)::integer / 5 from public.daily_questions q
      where q.family_id=p_family and (select count(*) from public.answers a where a.question_id=q.id)=2)
    - (select count(*)::integer from public.exam_challenges c where c.family_id=p_family and c.status in ('pending','active','completed')));
$$;
revoke all on function public.exam_tickets(uuid) from public;

create function public.exam_create_challenge() returns uuid language plpgsql security definer set search_path = '' as $$
declare v_family uuid := public.exam_family_id(); v_partner uuid; v_id uuid;
begin
  if v_family is null then raise exception 'FAMILY_NOT_CONNECTED'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_family::text, 92));
  update public.exam_challenges set status='expired' where family_id=v_family and status='pending' and expires_at <= now();
  if exists(select 1 from public.exam_challenges where family_id=v_family and status in ('pending','active')) then raise exception 'CHALLENGE_ALREADY_OPEN'; end if;
  if public.exam_tickets(v_family) < 1 then raise exception 'NO_TICKET'; end if;
  select user_id into v_partner from public.family_members where family_id=v_family and user_id<>auth.uid() and left_at is null;
  if v_partner is null then raise exception 'PARTNER_MISSING'; end if;
  insert into public.exam_challenges(family_id,challenger_id,invitee_id) values(v_family,auth.uid(),v_partner) returning id into v_id;
  insert into public.notifications(family_id,recipient_id,actor_id,kind,target_id) values(v_family,v_partner,auth.uid(),'challenge',v_id);
  return v_id;
end; $$;
revoke all on function public.exam_create_challenge() from public;
grant execute on function public.exam_create_challenge() to authenticated;

create function public.exam_change_challenge(p_id uuid, p_action text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.exam_challenges%rowtype; v_player uuid; v_target uuid; v_answer record; v_choices text[]; v_index integer; v_alt text[];
begin
  select * into v from public.exam_challenges where id=p_id for update;
  if not found or v.family_id <> public.exam_family_id() then raise exception 'CHALLENGE_NOT_FOUND'; end if;
  if v.status <> 'pending' then raise exception 'CHALLENGE_NOT_PENDING'; end if;
  if v.expires_at <= now() then update public.exam_challenges set status='expired' where id=p_id; raise exception 'CHALLENGE_EXPIRED'; end if;
  if p_action='cancel' and v.challenger_id=auth.uid() then update public.exam_challenges set status='cancelled' where id=p_id; return; end if;
  if p_action='decline' and v.invitee_id=auth.uid() then update public.exam_challenges set status='declined' where id=p_id; return; end if;
  if p_action<>'accept' or v.invitee_id<>auth.uid() then raise exception 'ACTION_FORBIDDEN'; end if;
  -- 각 플레이어에게 상대가 실제로 남긴 서로 다른 문답 3개를 낸다.
  foreach v_player in array array[v.challenger_id,v.invitee_id] loop
    v_target := case when v_player=v.challenger_id then v.invitee_id else v.challenger_id end;
    for v_answer in
      select q.prompt, a.content, row_number() over (order by q.question_date desc)::integer as no
      from public.answers a join public.daily_questions q on q.id=a.question_id
      where q.family_id=v.family_id and a.author_id=v_target
        and (select count(*) from public.answers a2 where a2.question_id=q.id)=2
      order by q.question_date desc limit 3
    loop
      select array_agg(x.content) into v_alt from (
        select distinct a.content from public.answers a join public.daily_questions q on q.id=a.question_id
        where q.family_id=v.family_id and a.author_id=v_target and a.content<>v_answer.content
        order by a.content limit 6
      ) x;
      v_alt := coalesce(v_alt,array[]::text[]) || array['함께 웃었던 평범한 하루','가족과 보낸 특별한 시간','다음에 함께 떠날 여행'];
      select array_agg(x order by random()) into v_alt from (select distinct x from unnest(v_alt) x where x<>v_answer.content limit 3) d;
      if array_length(v_alt,1)<>3 then raise exception 'NOT_ENOUGH_CHOICES'; end if;
      v_index := floor(random()*4)::integer;
      v_choices := array[]::text[];
      for i in 0..3 loop
        v_choices := array_append(v_choices,case when i=v_index then v_answer.content else v_alt[case when i<v_index then i+1 else i end] end);
      end loop;
      insert into public.exam_rounds(challenge_id,player_id,round_no,prompt,options,correct_index,actual_answer)
        values(p_id,v_player,v_answer.no,v_answer.prompt,v_choices,v_index,v_answer.content);
    end loop;
    if (select count(*) from public.exam_rounds where challenge_id=p_id and player_id=v_player)<>3 then raise exception 'NOT_ENOUGH_QUESTIONS'; end if;
  end loop;
  update public.exam_challenges set status='active',accepted_at=now() where id=p_id;
  insert into public.notifications(family_id,recipient_id,actor_id,kind,target_id) values(v.family_id,v.challenger_id,v.invitee_id,'challenge',p_id);
end; $$;
revoke all on function public.exam_change_challenge(uuid,text) from public;
grant execute on function public.exam_change_challenge(uuid,text) to authenticated;

create function public.exam_state() returns jsonb language plpgsql security definer set search_path = '' as $$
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
      'id',v.id,'tickets',public.exam_tickets(v_family),'my_score',v_mine,'partner_score',v_partner,'title',case when v_mine=3 then '추억 척척박사' when v_mine=2 then '가족 마음 탐험가' else '마음 탐험가' end);
  end if;
  select * into v_round from public.exam_rounds r where r.challenge_id=v.id and r.player_id=auth.uid()
    and not exists(select 1 from public.exam_submissions s where s.challenge_id=r.challenge_id and s.player_id=r.player_id and s.round_no=r.round_no)
    order by r.round_no limit 1 for update;
  if v_round.started_at is null then update public.exam_rounds set started_at=now() where challenge_id=v.id and player_id=auth.uid() and round_no=v_round.round_no returning * into v_round; end if;
  return jsonb_build_object('status','playing','id',v.id,'round',v_round.round_no,'prompt',v_round.prompt,
    'options',v_round.options,'deadline',v_round.started_at+interval '20 seconds');
end; $$;
revoke all on function public.exam_state() from public;
grant execute on function public.exam_state() to authenticated;

create function public.exam_submit(p_id uuid, p_round integer, p_index integer default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.exam_challenges%rowtype; r public.exam_rounds%rowtype; v_correct boolean; v_count integer;
begin
  select * into v from public.exam_challenges where id=p_id for update;
  if not found or v.family_id<>public.exam_family_id() or v.status<>'active' then raise exception 'CHALLENGE_NOT_ACTIVE'; end if;
  select * into r from public.exam_rounds where challenge_id=p_id and player_id=auth.uid() and round_no=p_round for update;
  if not found or r.started_at is null then raise exception 'ROUND_NOT_STARTED'; end if;
  if exists(select 1 from public.exam_submissions where challenge_id=p_id and player_id=auth.uid() and round_no=p_round) then raise exception 'ALREADY_SUBMITTED'; end if;
  if p_index is not null and p_index not between 0 and 3 then raise exception 'INVALID_OPTION'; end if;
  if now()>r.started_at+interval '20 seconds' then p_index:=null; end if;
  v_correct := p_index is not null and p_index=r.correct_index;
  insert into public.exam_submissions(challenge_id,player_id,round_no,selected_index,is_correct) values(p_id,auth.uid(),p_round,p_index,v_correct);
  select count(*) into v_count from public.exam_submissions where challenge_id=p_id;
  if v_count=6 then
    update public.exam_challenges set status='completed',completed_at=now() where id=p_id;
    insert into public.exam_titles(family_id,user_id,title,challenge_id)
      select v.family_id, m.user_id, case when count(*) filter(where s.is_correct)=3 then '추억 척척박사'
        when count(*) filter(where s.is_correct)=2 then '가족 마음 탐험가' else '마음 탐험가' end,p_id
      from public.family_members m join public.exam_submissions s on s.challenge_id=p_id and s.player_id=m.user_id
      where m.family_id=v.family_id group by m.user_id;
  end if;
  return jsonb_build_object('correct',v_correct,'timed_out',p_index is null,'selected_index',p_index,
    'correct_index',r.correct_index,'correct_option',r.options[r.correct_index+1],
    'actual_answer',r.actual_answer,'prompt',r.prompt,'round',p_round);
end; $$;
revoke all on function public.exam_submit(uuid,integer,integer) from public;
grant execute on function public.exam_submit(uuid,integer,integer) to authenticated;

create function public.exam_my_titles() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('title',t.title,'earned_at',t.earned_at) order by t.earned_at desc),'[]'::jsonb)
  from public.exam_titles t where t.user_id=(select auth.uid()) and t.family_id=public.exam_family_id();
$$;
revoke all on function public.exam_my_titles() from public;
grant execute on function public.exam_my_titles() to authenticated;
