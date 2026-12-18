create or replace function public.update_my_partner_nickname(p_nickname text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_nickname is null or char_length(btrim(p_nickname)) not between 1 and 20 then
    raise exception 'INVALID_NICKNAME';
  end if;
  update public.family_members m
  set nickname_for_partner = btrim(p_nickname)
  where m.user_id = v_user and m.left_at is null
    and exists (select 1 from public.families f where f.id = m.family_id and f.status = 'connected');
  if not found then raise exception 'FAMILY_NOT_CONNECTED'; end if;
end;
$$;
revoke all on function public.update_my_partner_nickname(text) from public, anon;
grant execute on function public.update_my_partner_nickname(text) to authenticated;
