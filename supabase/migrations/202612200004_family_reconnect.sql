create table public.family_reconnect_requests (
 id uuid primary key default gen_random_uuid(), family_id uuid not null references public.families(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade, recipient_id uuid not null references auth.users(id) on delete cascade,
 expires_at timestamptz not null default now()+interval '7 days', accepted_at timestamptz,
 check(sender_id<>recipient_id)
);
alter table public.family_reconnect_requests enable row level security;
revoke all on public.family_reconnect_requests from anon,authenticated;
create function public.request_family_reconnect(p_family uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare recipient uuid; request_id uuid;
begin
 perform 1 from public.families where id=p_family and status='closed' for update;
 if not found or not exists(select 1 from public.family_members where family_id=p_family and user_id=auth.uid()) then raise exception 'NOT_ALLOWED'; end if;
 select user_id into recipient from public.family_members where family_id=p_family and user_id<>auth.uid() limit 1;
 if recipient is null then raise exception 'FAMILY_UNAVAILABLE'; end if;
 select id into request_id from public.family_reconnect_requests where family_id=p_family and sender_id=auth.uid() and accepted_at is null and expires_at>now() limit 1;
 if request_id is null then insert into public.family_reconnect_requests(family_id,sender_id,recipient_id) values(p_family,auth.uid(),recipient) returning id into request_id; end if;
 return request_id;
end; $$;
create function public.accept_family_reconnect(p_request uuid) returns void language plpgsql security definer set search_path='' as $$
declare r public.family_reconnect_requests%rowtype;
begin
 select * into r from public.family_reconnect_requests where id=p_request for update;
 if not found or r.recipient_id is distinct from auth.uid() or r.expires_at<=now() then raise exception 'INVALID_REQUEST'; end if;
 perform 1 from public.families where id=r.family_id for update;
 if r.accepted_at is not null then return; end if;
 if exists(select 1 from public.family_members where user_id in(r.sender_id,r.recipient_id) and left_at is null) then raise exception 'ALREADY_CONNECTED'; end if;
 update public.family_members set left_at=null where family_id=r.family_id and user_id in(r.sender_id,r.recipient_id);
 update public.families set status='connected',closed_at=null,connected_at=now() where id=r.family_id;
 update public.family_reconnect_requests set accepted_at=now() where id=r.id;
end; $$;
revoke all on function public.request_family_reconnect(uuid),public.accept_family_reconnect(uuid) from public;
grant execute on function public.request_family_reconnect(uuid),public.accept_family_reconnect(uuid) to authenticated;
