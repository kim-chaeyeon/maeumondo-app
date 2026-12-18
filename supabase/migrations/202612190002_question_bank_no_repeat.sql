-- 이미 가족 중 한 사람이 답한 질문은 다시 배정하지 않는다.
insert into public.question_bank(prompt) values
  ('오늘 가장 먼저 떠오른 가족의 모습은 무엇인가요?'),
  ('함께한 하루 중 다시 보내고 싶은 날은 언제인가요?'),
  ('서로에게 배운 좋은 습관은 무엇인가요?'),
  ('가족과 함께 도전해 보고 싶은 일은 무엇인가요?'),
  ('어릴 적 우리 집에서 가장 좋아했던 공간은 어디였나요?'),
  ('요즘 나를 가장 기분 좋게 하는 작은 일은 무엇인가요?'),
  ('서로에게 듣고 싶은 말은 무엇인가요?'),
  ('함께 찍은 사진 중 가장 기억에 남는 사진은 무엇인가요?'),
  ('최근 가족 덕분에 힘이 났던 순간은 언제인가요?'),
  ('우리 가족만의 인사말을 만든다면 무엇이라고 하고 싶나요?'),
  ('함께 걷고 싶은 길은 어디인가요?'),
  ('서로 닮았다고 느끼는 점은 무엇인가요?'),
  ('가족에게 추천하고 싶은 노래는 무엇인가요?'),
  ('올해 가족과 꼭 해보고 싶은 일은 무엇인가요?'),
  ('서로의 어떤 표정을 가장 좋아하나요?'),
  ('가족과 먹었던 음식 중 다시 먹고 싶은 것은 무엇인가요?'),
  ('힘든 날 가족이 어떻게 해주면 좋겠나요?'),
  ('서로에게 고맙다고 말하고 싶은 일은 무엇인가요?'),
  ('함께 본 풍경 중 가장 아름다웠던 곳은 어디인가요?'),
  ('우리 집에서 가장 자주 웃는 순간은 언제인가요?'),
  ('서로에게 물어보고 싶었지만 아직 못 물어본 것은 무엇인가요?'),
  ('가족과 함께 배우고 싶은 것은 무엇인가요?'),
  ('서로의 하루 중 궁금한 시간은 언제인가요?'),
  ('우리 가족을 떠올리면 어떤 냄새가 생각나나요?'),
  ('가족에게 보여주고 싶은 나의 새로운 모습은 무엇인가요?'),
  ('함께 보내는 주말에 꼭 하고 싶은 일은 무엇인가요?'),
  ('서로의 가장 큰 장점은 무엇이라고 생각하나요?'),
  ('가족에게 다시 전하고 싶은 추억은 무엇인가요?'),
  ('오늘 가족에게 해주고 싶은 작은 일은 무엇인가요?'),
  ('어떤 순간에 가족이 내 편이라고 느끼나요?'),
  ('함께 가보고 싶은 동네나 장소는 어디인가요?'),
  ('서로의 웃음소리를 들었던 기억 중 가장 선명한 것은 무엇인가요?'),
  ('가족과 함께 만든 것 중 가장 뿌듯했던 것은 무엇인가요?'),
  ('서로에게 응원 한마디를 건넨다면 무엇이라고 말하고 싶나요?'),
  ('우리 가족의 하루를 영화로 만든다면 제목은 무엇일까요?'),
  ('서로에게 알려주고 싶은 요즘의 관심사는 무엇인가요?'),
  ('가족과 다시 해보고 싶은 놀이는 무엇인가요?'),
  ('우리 가족이 가장 편안해지는 시간은 언제인가요?'),
  ('서로에게 선물하고 싶은 하루는 어떤 하루인가요?'),
  ('함께 해낸 일 중 가장 자랑스러운 일은 무엇인가요?'),
  ('가족과 나누고 싶은 어린 시절 이야기는 무엇인가요?'),
  ('서로가 요즘 잘하고 있다고 느끼는 것은 무엇인가요?'),
  ('가족과 함께 듣고 싶은 노래는 무엇인가요?'),
  ('서로에게 남기고 싶은 짧은 편지는 무엇인가요?'),
  ('다음에 함께 사진을 찍고 싶은 곳은 어디인가요?'),
  ('가족에게 가장 먼저 자랑하고 싶은 일이 생기면 무엇인가요?'),
  ('우리 집에서 가장 따뜻하다고 느끼는 순간은 언제인가요?'),
  ('서로를 위해 함께 바꾸고 싶은 작은 습관은 무엇인가요?'),
  ('올해가 끝날 때 함께 기억하고 싶은 일은 무엇인가요?'),
  ('오늘 서로에게 꼭 전하고 싶은 마음은 무엇인가요?');
create unique index question_bank_prompt_unique on public.question_bank(prompt);

alter table public.daily_questions add column question_bank_id integer references public.question_bank(id);
update public.daily_questions dq set question_bank_id = qb.id
from public.question_bank qb where dq.prompt = qb.prompt and dq.question_bank_id is null;
create index daily_questions_family_bank_idx on public.daily_questions(family_id, question_bank_id);

create or replace function public.get_today_question()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_family uuid;
  v_date date := (now() at time zone 'Asia/Seoul')::date;
  v_question public.daily_questions%rowtype;
  v_bank_id integer;
  v_prompt text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select m.family_id into v_family from public.family_members m join public.families f on f.id = m.family_id
    where m.user_id = v_user and m.left_at is null and f.status = 'connected';
  if v_family is null then raise exception 'FAMILY_NOT_CONNECTED'; end if;

  select * into v_question from public.daily_questions
    where family_id = v_family and question_date = v_date;
  if not found then
    select qb.id, qb.prompt into v_bank_id, v_prompt
    from public.question_bank qb
    where not exists (
      select 1 from public.daily_questions previous
      join public.answers a on a.question_id = previous.id
      where previous.family_id = v_family and previous.question_bank_id = qb.id
    )
    order by
      exists(select 1 from public.daily_questions previous
        where previous.family_id = v_family and previous.question_bank_id = qb.id),
      md5(v_family::text || ':' || qb.id::text)
    limit 1;
    if v_bank_id is null then raise exception 'NO_AVAILABLE_QUESTIONS'; end if;
    insert into public.daily_questions(family_id, question_date, prompt, question_bank_id)
      values (v_family, v_date, v_prompt, v_bank_id)
      on conflict (family_id, question_date) do nothing;
    select * into v_question from public.daily_questions
      where family_id = v_family and question_date = v_date;
  end if;

  return jsonb_build_object('id', v_question.id, 'family_id', v_family, 'question_date', v_date,
    'prompt', v_question.prompt,
    'my_answered', exists(select 1 from public.answers a where a.question_id = v_question.id and a.author_id = v_user),
    'partner_answered', exists(select 1 from public.answers a where a.question_id = v_question.id and a.author_id <> v_user));
end;
$$;
