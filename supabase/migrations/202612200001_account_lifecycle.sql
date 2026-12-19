-- Keep a closed family's records and restore them only when the same two users reconnect.
create or replace function public.disconnect_my_family() returns void
language plpgsql security definer set search_path = '' as $$
declare v_family uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select m.family_id into v_family from public.family_members m
    join public.families f on f.id=m.family_id
    where m.user_id=auth.uid() and m.left_at is null and f.status='connected'
    for update of f;
  if v_family is null then raise exception 'FAMILY_NOT_CONNECTED'; end if;
  update public.exam_challenges set status='cancelled'
    where family_id=v_family and status in ('pending','active');
  update public.family_members set left_at=now() where family_id=v_family and left_at is null;
  update public.families set status='closed', closed_at=now() where id=v_family;
end; $$;
revoke all on function public.disconnect_my_family() from public;
grant execute on function public.disconnect_my_family() to authenticated;

create or replace function public.accept_family_invite(p_code text, p_nickname text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_invite public.family_invites%rowtype;
  v_invite_id uuid;
  v_family_id uuid;
  v_status text;
  v_old uuid;
  v_inviter_member public.family_members%rowtype;
  v_invitee_member public.family_members%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  p_nickname := btrim(coalesce(p_nickname, ''));
  if char_length(p_nickname) not between 1 and 20 then raise exception 'INVALID_NICKNAME'; end if;
  p_code := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g'));
  if char_length(p_code) <> 12 then raise exception 'INVITE_INVALID'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select id, family_id into v_invite_id, v_family_id from public.family_invites
    where code_hash=extensions.digest(p_code, 'sha256');
  if not found then raise exception 'INVITE_INVALID'; end if;
  select status into v_status from public.families where id=v_family_id for update;
  select * into v_invite from public.family_invites where id=v_invite_id for update;
  if not found then raise exception 'INVITE_INVALID'; end if;
  if v_invite.accepted_at is not null then raise exception 'INVITE_USED'; end if;
  if v_invite.expires_at <= now() then raise exception 'INVITE_EXPIRED'; end if;
  if v_status <> 'pending' then raise exception 'INVITE_INVALID'; end if;
  if v_invite.created_by=v_user then raise exception 'SELF_INVITE'; end if;
  if exists(select 1 from public.family_members where user_id=v_user and left_at is null) then
    raise exception 'ALREADY_IN_FAMILY';
  end if;
  -- A previous family is reusable only for this exact pair and the same roles.
  select f.id into v_old from public.families f
    where f.status='closed' and f.id<>v_family_id
      and (select count(*) from public.family_members m where m.family_id=f.id)=2
      and exists(select 1 from public.family_members m where m.family_id=f.id and m.user_id=v_user and m.role=v_invite.invitee_role)
      and exists(select 1 from public.family_members m where m.family_id=f.id and m.user_id=v_invite.created_by)
    order by f.closed_at desc limit 1 for update of f;
  if v_old is not null then
    select * into v_inviter_member from public.family_members where family_id=v_old and user_id=v_invite.created_by;
    select * into v_invitee_member from public.family_members where family_id=v_old and user_id=v_user;
    update public.family_members set left_at=now() where family_id=v_family_id and user_id=v_invite.created_by;
    update public.families set status='closed', closed_at=now() where id=v_family_id;
    update public.family_invites set accepted_by=v_user, accepted_at=now() where id=v_invite_id;
    update public.family_members set left_at=null, nickname_for_partner=case when user_id=v_user then p_nickname else nickname_for_partner end
      where family_id=v_old and user_id in (v_user,v_invite.created_by);
    update public.families set status='connected', closed_at=null, connected_at=now() where id=v_old;
    return jsonb_build_object('family_id',v_old,'role',v_invitee_member.role,'restored',true);
  end if;
  insert into public.family_members(family_id,user_id,role,nickname_for_partner)
    values(v_family_id,v_user,v_invite.invitee_role,p_nickname);
  update public.family_invites set accepted_by=v_user, accepted_at=now() where id=v_invite_id;
  update public.families set status='connected', connected_at=now() where id=v_family_id;
  return jsonb_build_object('family_id',v_family_id,'role',v_invite.invitee_role,'restored',false);
end; $$;
revoke all on function public.accept_family_invite(text,text) from public;
grant execute on function public.accept_family_invite(text,text) to authenticated;

-- Invoked only by the authenticated delete-account Edge Function with service role.
create or replace function public.purge_account_data(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_family uuid; v_survivor uuid;
begin
  if auth.role()<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED'; end if;
  for v_family in select family_id from public.family_members where user_id=p_user loop
    select user_id into v_survivor from public.family_members
      where family_id=v_family and user_id<>p_user limit 1;
    update public.exam_challenges set status='cancelled' where family_id=v_family and status in ('pending','active');
    delete from public.family_ai_results where family_id=v_family;
    delete from public.memory_ai_summaries where family_id=v_family;
    delete from public.exam_challenges where family_id=v_family and (challenger_id=p_user or invitee_id=p_user);
    delete from public.exam_title_preferences where family_id=v_family and user_id=p_user;
    delete from public.exam_titles where family_id=v_family and user_id=p_user;
    delete from public.notifications where family_id=v_family and (actor_id=p_user or recipient_id=p_user);
    delete from public.answer_reactions where family_id=v_family and actor_id=p_user;
    delete from public.answer_comments where family_id=v_family and author_id=p_user;
    delete from public.answer_media where family_id=v_family and owner_id=p_user;
    delete from public.answers where family_id=v_family and author_id=p_user;
    delete from public.family_invites where family_id=v_family and (created_by=p_user or accepted_by=p_user);
    delete from public.family_members where family_id=v_family and user_id=p_user;
    if v_survivor is null then
      delete from public.families where id=v_family;
    else
      update public.families set created_by=v_survivor,status='closed',closed_at=now() where id=v_family;
      update public.family_members set left_at=now() where family_id=v_family and left_at is null;
    end if;
  end loop;
  delete from public.exam_title_preferences where user_id=p_user;
  delete from public.exam_titles where user_id=p_user;
  delete from public.notifications where actor_id=p_user or recipient_id=p_user;
  delete from public.answer_reactions where actor_id=p_user;
  delete from public.answer_comments where author_id=p_user;
  delete from public.answer_media where owner_id=p_user;
  delete from public.answers where author_id=p_user;
  delete from public.exam_challenges where challenger_id=p_user or invitee_id=p_user;
  delete from public.family_invites where created_by=p_user or accepted_by=p_user;
  delete from public.family_members where user_id=p_user;
  delete from public.profiles where id=p_user;
end; $$;
revoke all on function public.purge_account_data(uuid) from public;
grant execute on function public.purge_account_data(uuid) to service_role;
