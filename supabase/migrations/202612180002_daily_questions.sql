-- 5단계: 가족별 오늘의 문답. 날짜는 한국 시간 기준이다.
create table public.question_bank (
  id integer generated always as identity primary key,
  prompt text not null check (char_length(prompt) between 1 and 300)
);
insert into public.question_bank(prompt) values
  ('가장 행복했던 순간은 언제였나요?'),
  ('서로에게 가장 고마웠던 순간은 언제였나요?'),
  ('함께 가고 싶은 곳은 어디인가요?'),
  ('최근에 가장 많이 웃었던 일은 무엇인가요?'),
  ('우리 가족을 한 단어로 표현하면 무엇인가요?'),
  ('서로에게 꼭 전하고 싶은 말은 무엇인가요?'),
  ('함께 먹었던 음식 중 가장 기억에 남는 것은 무엇인가요?'),
  ('어릴 때 가장 좋아했던 놀이는 무엇인가요?'),
  ('요즘 새롭게 해보고 싶은 일은 무엇인가요?'),
  ('서로를 생각하면 떠오르는 색깔은 무엇인가요?');

create table public.daily_questions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  question_date date not null,
  prompt text not null,
  created_at timestamptz not null default now(),
  unique (family_id, question_date),
  unique (id, family_id)
);
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null,
  family_id uuid not null,
  author_id uuid not null references auth.users(id),
  content text not null check (char_length(btrim(content)) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (question_id, author_id),
  unique (id, family_id),
  foreign key (question_id, family_id) references public.daily_questions(id, family_id) on delete cascade
);
create index answers_family_question_idx on public.answers(family_id, question_id);
create table public.answer_media (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null,
  family_id uuid not null,
  owner_id uuid not null references auth.users(id),
  kind text not null check (kind in ('photo', 'audio')),
  storage_path text not null unique,
  mime_type text not null,
  created_at timestamptz not null default now(),
  foreign key (answer_id, family_id) references public.answers(id, family_id) on delete cascade,
  check (storage_path like family_id::text || '/' || answer_id::text || '/%')
);
create table public.answer_reactions (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null,
  family_id uuid not null,
  actor_id uuid not null references auth.users(id),
  reaction text not null check (reaction in ('thanks', 'funny', 'touched')),
  created_at timestamptz not null default now(),
  unique (answer_id, actor_id),
  foreign key (answer_id, family_id) references public.answers(id, family_id) on delete cascade
);
create table public.answer_comments (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null,
  family_id uuid not null,
  author_id uuid not null references auth.users(id),
  content text not null check (char_length(btrim(content)) between 1 and 100),
  created_at timestamptz not null default now(),
  foreign key (answer_id, family_id) references public.answers(id, family_id) on delete cascade
);

create function public.both_answered(p_question_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.answers a where a.question_id = p_question_id) = 2
    and exists (select 1 from public.daily_questions q join public.families f on f.id = q.family_id
      where q.id = p_question_id and f.status = 'connected');
$$;
revoke all on function public.both_answered(uuid) from public;
grant execute on function public.both_answered(uuid) to authenticated;

create function public.get_today_question()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_family uuid;
  v_date date := (now() at time zone 'Asia/Seoul')::date;
  v_question public.daily_questions%rowtype;
  v_bank_count integer;
  v_bank_index integer;
  v_prompt text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select m.family_id into v_family from public.family_members m join public.families f on f.id = m.family_id
    where m.user_id = v_user and m.left_at is null and f.status = 'connected';
  if v_family is null then raise exception 'FAMILY_NOT_CONNECTED'; end if;
  select count(*) into v_bank_count from public.question_bank;
  if v_bank_count = 0 then raise exception 'NO_QUESTIONS'; end if;
  v_bank_index := 1 + mod((v_date - date '2026-01-01'), v_bank_count);
  select prompt into v_prompt from public.question_bank where id = v_bank_index;
  insert into public.daily_questions(family_id, question_date, prompt) values (v_family, v_date, v_prompt)
    on conflict (family_id, question_date) do nothing;
  select * into v_question from public.daily_questions where family_id = v_family and question_date = v_date;
  return jsonb_build_object('id', v_question.id, 'family_id', v_family, 'question_date', v_date,
    'prompt', v_question.prompt,
    'my_answered', exists(select 1 from public.answers a where a.question_id = v_question.id and a.author_id = v_user),
    'partner_answered', exists(select 1 from public.answers a where a.question_id = v_question.id and a.author_id <> v_user));
end;
$$;
revoke all on function public.get_today_question() from public;
grant execute on function public.get_today_question() to authenticated;

alter table public.question_bank enable row level security;
alter table public.daily_questions enable row level security;
alter table public.answers enable row level security;
alter table public.answer_media enable row level security;
alter table public.answer_reactions enable row level security;
alter table public.answer_comments enable row level security;
revoke all on public.question_bank, public.daily_questions, public.answers, public.answer_media, public.answer_reactions, public.answer_comments from anon, authenticated;
grant select on public.daily_questions, public.answers, public.answer_media, public.answer_reactions, public.answer_comments to authenticated;
grant insert, update, delete on public.answers, public.answer_reactions to authenticated;
grant insert, delete on public.answer_media to authenticated;
grant insert on public.answer_comments to authenticated;

create policy "가족 질문 조회" on public.daily_questions for select to authenticated
  using (public.is_active_family_member(family_id));
create policy "내 답변 또는 양쪽 답변 조회" on public.answers for select to authenticated
  using (public.is_active_family_member(family_id) and (author_id = (select auth.uid()) or public.both_answered(question_id)));
create policy "내 답변 작성" on public.answers for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_active_family_member(family_id)
    and exists(select 1 from public.families f where f.id = family_id and f.status = 'connected'));
create policy "내 답변 수정" on public.answers for update to authenticated
  using (author_id = (select auth.uid()) and public.is_active_family_member(family_id))
  with check (author_id = (select auth.uid()) and public.is_active_family_member(family_id));
create policy "내 답변 삭제" on public.answers for delete to authenticated
  using (author_id = (select auth.uid()) and public.is_active_family_member(family_id));
create policy "첨부 조회" on public.answer_media for select to authenticated
  using (public.is_active_family_member(family_id) and
    (owner_id = (select auth.uid()) or exists(select 1 from public.answers a where a.id = answer_id and public.both_answered(a.question_id))));
create policy "내 첨부 작성" on public.answer_media for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.is_active_family_member(family_id)
    and exists(select 1 from public.answers a where a.id = answer_id and a.author_id = (select auth.uid())));
create policy "내 첨부 삭제" on public.answer_media for delete to authenticated
  using (owner_id = (select auth.uid()));
create policy "공개된 답변의 반응 조회" on public.answer_reactions for select to authenticated
  using (public.is_active_family_member(family_id) and exists(select 1 from public.answers a where a.id = answer_id and public.both_answered(a.question_id)));
create policy "상대 공개 답변에 반응" on public.answer_reactions for insert to authenticated
  with check (actor_id = (select auth.uid()) and public.is_active_family_member(family_id)
    and exists(select 1 from public.answers a where a.id = answer_id and a.author_id <> (select auth.uid()) and public.both_answered(a.question_id)));
create policy "내 반응 변경" on public.answer_reactions for update to authenticated
  using (actor_id = (select auth.uid())) with check (actor_id = (select auth.uid()) and public.is_active_family_member(family_id));
create policy "내 반응 삭제" on public.answer_reactions for delete to authenticated using (actor_id = (select auth.uid()));
create policy "공개된 답변의 댓글 조회" on public.answer_comments for select to authenticated
  using (public.is_active_family_member(family_id) and exists(select 1 from public.answers a where a.id = answer_id and public.both_answered(a.question_id)));
create policy "상대 공개 답변에 댓글" on public.answer_comments for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_active_family_member(family_id)
    and exists(select 1 from public.answers a where a.id = answer_id and a.author_id <> (select auth.uid()) and public.both_answered(a.question_id)));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('answer-media', 'answer-media', false, 10485760, array['image/jpeg','image/png','image/webp','audio/mp4','audio/mpeg','audio/webm'])
on conflict (id) do nothing;
create policy "내 답변 파일 업로드" on storage.objects for insert to authenticated
  with check (bucket_id = 'answer-media' and exists (
    select 1 from public.answers a where a.family_id::text = (storage.foldername(name))[1]
      and a.id::text = (storage.foldername(name))[2] and a.author_id = (select auth.uid())));
create policy "답변 파일 열기" on storage.objects for select to authenticated
  using (bucket_id = 'answer-media' and exists (
    select 1 from public.answers a where a.family_id::text = (storage.foldername(name))[1]
      and a.id::text = (storage.foldername(name))[2]
      and public.is_active_family_member(a.family_id)
      and (a.author_id = (select auth.uid()) or public.both_answered(a.question_id))));
create policy "내 답변 파일 삭제" on storage.objects for delete to authenticated
  using (bucket_id = 'answer-media' and exists (
    select 1 from public.answers a where a.family_id::text = (storage.foldername(name))[1]
      and a.id::text = (storage.foldername(name))[2] and a.author_id = (select auth.uid())));
