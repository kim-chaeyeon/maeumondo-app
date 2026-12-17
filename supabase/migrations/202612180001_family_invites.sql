-- 4단계: 가족 연결. 질문·답변 테이블은 이 단계에서 만들지 않는다.
create table public.families (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id),
  status text not null default 'pending' check (status in ('pending', 'connected', 'closed')),
  created_at timestamptz not null default now(),
  connected_at timestamptz,
  closed_at timestamptz
);

create table public.family_members (
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('parent', 'child')),
  nickname_for_partner text not null check (char_length(btrim(nickname_for_partner)) between 1 and 20),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (family_id, user_id)
);
create unique index family_members_one_active_role on public.family_members(family_id, role) where left_at is null;
create unique index family_members_one_active_family on public.family_members(user_id) where left_at is null;

create table public.family_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  invitee_role text not null check (invitee_role in ('parent', 'child')),
  code_hash bytea not null unique,
  expires_at timestamptz not null,
  accepted_by uuid references auth.users(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  check ((accepted_by is null) = (accepted_at is null))
);
create unique index family_invites_one_open on public.family_invites(family_id)
  where accepted_at is null;

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.family_invites enable row level security;
revoke all on public.families, public.family_members, public.family_invites from anon, authenticated;
grant select on public.families, public.family_members to authenticated;

create function public.is_active_family_member(p_family_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.family_members m
    where m.family_id = p_family_id and m.user_id = (select auth.uid()) and m.left_at is null
  );
$$;
revoke all on function public.is_active_family_member(uuid) from public;
grant execute on function public.is_active_family_member(uuid) to authenticated;

create policy "가족 구성원만 가족 조회" on public.families
  for select to authenticated using (public.is_active_family_member(id));
create policy "가족 구성원만 구성원 조회" on public.family_members
  for select to authenticated using (public.is_active_family_member(family_id));

create function public.create_family_and_invite(p_role text, p_nickname text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_family uuid;
  v_code text;
  v_expires timestamptz := now() + interval '7 days';
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_role not in ('parent', 'child') then raise exception 'INVALID_ROLE'; end if;
  p_nickname := btrim(coalesce(p_nickname, ''));
  if char_length(p_nickname) not between 1 and 20 then raise exception 'INVALID_NICKNAME'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if exists (select 1 from public.family_members where user_id = v_user and left_at is null) then
    raise exception 'ALREADY_IN_FAMILY';
  end if;
  v_code := upper(substr(encode(extensions.gen_random_bytes(12), 'hex'), 1, 12));
  insert into public.families(created_by) values (v_user) returning id into v_family;
  insert into public.family_members(family_id, user_id, role, nickname_for_partner)
    values (v_family, v_user, p_role, p_nickname);
  insert into public.family_invites(family_id, created_by, invitee_role, code_hash, expires_at)
    values (v_family, v_user, case when p_role = 'parent' then 'child' else 'parent' end,
      extensions.digest(v_code, 'sha256'), v_expires);
  return jsonb_build_object('family_id', v_family, 'code', v_code, 'expires_at', v_expires);
end;
$$;

create function public.preview_family_invite(p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_invite public.family_invites%rowtype;
  v_role text;
begin
  p_code := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g'));
  if char_length(p_code) <> 12 then return jsonb_build_object('status', 'invalid'); end if;
  select * into v_invite from public.family_invites
    where code_hash = extensions.digest(p_code, 'sha256');
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  if v_invite.accepted_at is not null then return jsonb_build_object('status', 'used'); end if;
  if v_invite.expires_at <= now() then return jsonb_build_object('status', 'expired'); end if;
  if not exists (select 1 from public.families where id = v_invite.family_id and status = 'pending') then
    return jsonb_build_object('status', 'invalid');
  end if;
  select role into v_role from public.family_members
    where family_id = v_invite.family_id and user_id = v_invite.created_by;
  return jsonb_build_object('status', 'valid', 'inviter_role', v_role,
    'invitee_role', v_invite.invitee_role, 'expires_at', v_invite.expires_at);
end;
$$;

create function public.accept_family_invite(p_code text, p_nickname text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_invite public.family_invites%rowtype;
  v_invite_id uuid;
  v_family_id uuid;
  v_status text;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  p_nickname := btrim(coalesce(p_nickname, ''));
  if char_length(p_nickname) not between 1 and 20 then raise exception 'INVALID_NICKNAME'; end if;
  p_code := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g'));
  if char_length(p_code) <> 12 then raise exception 'INVITE_INVALID'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select id, family_id into v_invite_id, v_family_id from public.family_invites
    where code_hash = extensions.digest(p_code, 'sha256');
  if not found then raise exception 'INVITE_INVALID'; end if;
  -- 재발급과 같은 순서로 가족 행을 먼저 잠가 교착을 피한다.
  select status into v_status from public.families where id = v_family_id for update;
  select * into v_invite from public.family_invites where id = v_invite_id for update;
  if not found then raise exception 'INVITE_INVALID'; end if;
  if v_invite.accepted_at is not null then raise exception 'INVITE_USED'; end if;
  if v_invite.expires_at <= now() then raise exception 'INVITE_EXPIRED'; end if;
  if v_status <> 'pending' then raise exception 'INVITE_INVALID'; end if;
  if v_invite.created_by = v_user then raise exception 'SELF_INVITE'; end if;
  if exists (select 1 from public.family_members where user_id = v_user and left_at is null) then
    raise exception 'ALREADY_IN_FAMILY';
  end if;
  insert into public.family_members(family_id, user_id, role, nickname_for_partner)
    values (v_invite.family_id, v_user, v_invite.invitee_role, p_nickname);
  update public.family_invites set accepted_by = v_user, accepted_at = now() where id = v_invite.id;
  update public.families set status = 'connected', connected_at = now() where id = v_invite.family_id;
  return jsonb_build_object('family_id', v_invite.family_id, 'role', v_invite.invitee_role);
end;
$$;

create function public.get_my_family()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_family public.families%rowtype;
  v_me public.family_members%rowtype;
  v_partner public.family_members%rowtype;
begin
  if v_user is null then return null; end if;
  select * into v_me from public.family_members where user_id = v_user and left_at is null;
  if not found then return null; end if;
  select * into v_family from public.families where id = v_me.family_id;
  select * into v_partner from public.family_members
    where family_id = v_me.family_id and user_id <> v_user and left_at is null;
  return jsonb_build_object(
    'family_id', v_family.id, 'status', v_family.status, 'role', v_me.role,
    'nickname_for_partner', v_me.nickname_for_partner,
    'partner_role', case when v_family.status = 'connected' then v_partner.role else null end,
    'partner_nickname_for_me', case when v_family.status = 'connected' then v_partner.nickname_for_partner else null end
  );
end;
$$;

create function public.reissue_family_invite()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_family uuid;
  v_role text;
  v_code text;
  v_expires timestamptz := now() + interval '7 days';
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select m.family_id, m.role into v_family, v_role from public.family_members m
    join public.families f on f.id = m.family_id
    where m.user_id = v_user and m.left_at is null and f.status = 'pending' for update of f;
  if not found then raise exception 'NO_PENDING_FAMILY'; end if;
  if not exists (select 1 from public.families where id = v_family and created_by = v_user) then
    raise exception 'NOT_INVITER';
  end if;
  v_code := upper(substr(encode(extensions.gen_random_bytes(12), 'hex'), 1, 12));
  delete from public.family_invites where family_id = v_family and accepted_at is null;
  insert into public.family_invites(family_id, created_by, invitee_role, code_hash, expires_at)
    values (v_family, v_user, case when v_role = 'parent' then 'child' else 'parent' end,
      extensions.digest(v_code, 'sha256'), v_expires);
  return jsonb_build_object('family_id', v_family, 'code', v_code, 'expires_at', v_expires);
end;
$$;

revoke all on function public.create_family_and_invite(text, text) from public;
revoke all on function public.preview_family_invite(text) from public;
revoke all on function public.accept_family_invite(text, text) from public;
revoke all on function public.get_my_family() from public;
revoke all on function public.reissue_family_invite() from public;
grant execute on function public.create_family_and_invite(text, text) to authenticated;
grant execute on function public.preview_family_invite(text) to anon, authenticated;
grant execute on function public.accept_family_invite(text, text) to authenticated;
grant execute on function public.get_my_family() to authenticated;
grant execute on function public.reissue_family_invite() to authenticated;
