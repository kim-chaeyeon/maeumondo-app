-- delete-account needs to enumerate only the departing user's media before cleanup.
grant select on public.family_members, public.answer_media to service_role;
