create table if not exists public.memory_ai_summaries (
  question_id uuid primary key references public.daily_questions(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  source_hash text not null,
  summary text not null check (char_length(summary) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists memory_ai_summaries_family_idx on public.memory_ai_summaries(family_id);
alter table public.memory_ai_summaries enable row level security;
revoke all on public.memory_ai_summaries from anon, authenticated;
grant select on public.memory_ai_summaries to authenticated;
grant select, insert, update on public.memory_ai_summaries to service_role;

create policy "연결된 가족만 AI 요약 조회" on public.memory_ai_summaries
  for select to authenticated using (public.is_active_family_member(family_id)
    and public.both_answered(question_id));
