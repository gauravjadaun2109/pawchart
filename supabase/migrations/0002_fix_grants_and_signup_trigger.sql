-- PawChart Fix: Table/Function Grants, Public Verified Clinic Listing, & Automatic Profile Trigger
-- Run this in the Supabase SQL Editor after 0001_initial_schema.sql.

-- 1. Schema & table privileges (RLS policies still strictly govern every row)
grant usage on schema public to anon, authenticated;
grant select on table public.clinics to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- 2. Allow unauthenticated users on /auth to view verified clinics in the signup dropdown
drop policy if exists "clinics_select_verified_anon" on public.clinics;
create policy "clinics_select_verified_anon"
  on public.clinics for select to anon
  using (is_verified = true);

-- 3. Automatic profile creation trigger when a user signs up via Supabase Auth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  insert into public.profiles (id, role, full_name, phone, email, clinic_id)
  values (
    new.id,
    case
      when (new.raw_user_meta_data ->> 'role') in ('owner', 'vet_admin', 'vet', 'vet_staff')
      then new.raw_user_meta_data ->> 'role'
      else 'owner'
    end,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'User'), '@', 1)),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
      '+1' || lpad((abs(hashtext(new.id::text)) % 10000000000)::text, 10, '0')
    ),
    coalesce(new.email, ''),
    case
      when (new.raw_user_meta_data ->> 'role') in ('vet_admin', 'vet', 'vet_staff')
        and nullif(new.raw_user_meta_data ->> 'clinic_id', '') is not null
      then (new.raw_user_meta_data ->> 'clinic_id')::uuid
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$fn$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 4. Backfill any auth.users created before this trigger was installed
insert into public.profiles (id, role, full_name, phone, email, clinic_id)
select
  u.id,
  case
    when (u.raw_user_meta_data ->> 'role') in ('owner', 'vet_admin', 'vet', 'vet_staff')
    then u.raw_user_meta_data ->> 'role'
    else 'owner'
  end,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(u.email, 'User'), '@', 1)),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'phone'), ''),
    '+1' || lpad((abs(hashtext(u.id::text)) % 10000000000)::text, 10, '0')
  ),
  coalesce(u.email, ''),
  case
    when (u.raw_user_meta_data ->> 'role') in ('vet_admin', 'vet', 'vet_staff')
      and nullif(u.raw_user_meta_data ->> 'clinic_id', '') is not null
    then (u.raw_user_meta_data ->> 'clinic_id')::uuid
    else null
  end
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict do nothing;
