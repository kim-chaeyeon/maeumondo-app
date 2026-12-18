-- 6단계: 가족에게 전달할 알림과 읽음 상태.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('answer', 'poke', 'reaction', 'comment', 'challenge')),
  target_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (recipient_id <> actor_id)
);
create index notifications_recipient_created_idx on public.notifications(recipient_id, created_at desc);

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select, update (read_at) on public.notifications to authenticated;
create policy "내 알림 조회" on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()) and public.is_active_family_member(family_id));
create policy "내 알림 읽음" on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid()) and public.is_active_family_member(family_id))
  with check (recipient_id = (select auth.uid()) and public.is_active_family_member(family_id));

create function public.notify_family_answer() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_recipient uuid;
begin
  select m.user_id into v_recipient from public.family_members m
    where m.family_id = new.family_id and m.user_id <> new.author_id and m.left_at is null limit 1;
  if v_recipient is not null then
    insert into public.notifications(family_id, recipient_id, actor_id, kind, target_id)
      values (new.family_id, v_recipient, new.author_id, 'answer', new.question_id);
  end if;
  return new;
end;
$$;
revoke all on function public.notify_family_answer() from public;
create trigger notify_family_answer_insert after insert on public.answers
  for each row execute function public.notify_family_answer();
