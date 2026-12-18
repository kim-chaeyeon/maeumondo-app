alter table public.answer_media
  add column if not exists caption text
  check (caption is null or char_length(caption) <= 60);
