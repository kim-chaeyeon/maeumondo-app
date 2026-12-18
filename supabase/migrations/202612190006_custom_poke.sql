create or replace function public.send_family_poke(p_message text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_actor uuid := auth.uid(); v_family uuid; v_recipient uuid; v_id uuid;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_message is null or char_length(btrim(p_message)) < 1 or char_length(btrim(p_message)) > 500 then
    raise exception 'INVALID_POKE';
  end if;
  select a.family_id, b.user_id into v_family, v_recipient
    from public.family_members a join public.family_members b on b.family_id=a.family_id and b.user_id<>a.user_id and b.left_at is null
    join public.families f on f.id=a.family_id and f.status='connected'
    where a.user_id=v_actor and a.left_at is null limit 1;
  if v_recipient is null then raise exception 'FAMILY_NOT_CONNECTED'; end if;
  if exists (select 1 from public.notifications where actor_id=v_actor and recipient_id=v_recipient and kind='poke' and created_at > now()-interval '1 minute') then
    raise exception 'POKE_TOO_SOON';
  end if;
  insert into public.notifications(family_id,recipient_id,actor_id,kind,message)
    values(v_family,v_recipient,v_actor,'poke',btrim(p_message)) returning id into v_id;
  return v_id;
end; $$;
