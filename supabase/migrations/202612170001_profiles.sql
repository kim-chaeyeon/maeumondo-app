create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert (id) on public.profiles to authenticated;
create policy "본인 프로필 조회" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "본인 프로필 생성" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
