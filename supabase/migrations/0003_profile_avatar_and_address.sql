-- Optional migration: persist owner profile picture & home address directly in public.profiles
-- (The web app also syncs these to auth user_metadata automatically as a fallback.)

alter table public.profiles
  add column if not exists avatar_url text not null default '',
  add column if not exists address text not null default '';
