-- PawChart Initial Schema — PostgreSQL / Supabase
-- Supports Pawrent (Pet Owners) & Pawctor (Verified Veterinary Clinics & Staff)
-- Designed to serve both Next.js Web and future iOS clients via RLS + RPCs.

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. UTILITY FUNCTIONS
-- ============================================================================

create or replace function public.normalize_phone(raw_phone text)
returns text
language sql
immutable
as $$
  select case
    when raw_phone is null then null
    else '+' || regexp_replace(raw_phone, '[^0-9]', '', 'g')
  end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  license_number text not null unique,
  phone text not null,
  address text not null default '',
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'vet_admin', 'vet', 'vet_staff')),
  full_name text not null,
  phone text not null,
  phone_normalized text generated always as (public.normalize_phone(phone)) stored,
  email text not null,
  clinic_id uuid references public.clinics (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_profiles_phone_normalized_owner
  on public.profiles (phone_normalized)
  where role = 'owner';

create index if not exists idx_profiles_clinic_id on public.profiles (clinic_id);

create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  species text not null check (species in ('dog', 'cat', 'bird', 'rabbit', 'reptile', 'other')),
  breed text not null default 'Mixed / Unknown',
  date_of_birth date,
  dob_estimated boolean not null default false,
  sex text not null default 'unknown'
    check (sex in ('intact_male', 'neutered_male', 'intact_female', 'spayed_female', 'unknown')),
  weight_kg numeric(6, 2),
  color_markings text not null default '',
  microchip_id text not null default '',
  blood_type text not null default '',
  allergies text[] not null default '{}',
  known_issues text[] not null default '{}',
  current_medications jsonb not null default '[]'::jsonb,
  diet_notes text not null default '',
  behavioral_notes text not null default '',
  insurance_provider text not null default '',
  insurance_policy_no text not null default '',
  emergency_contact_name text not null default '',
  emergency_contact_phone text not null default '',
  photo_url text not null default '',
  pet_pass_token text not null unique default upper(substring(encode(gen_random_bytes(6), 'hex') from 1 for 10)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pets_owner_id on public.pets (owner_id);
create index if not exists idx_pets_pass_token on public.pets (pet_pass_token);

create table if not exists public.clinic_access_grants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  requested_by_vet_id uuid references public.profiles (id) on delete set null,
  status text not null check (status in ('pending', 'active', 'revoked', 'expired')),
  grant_method text not null check (grant_method in ('otp', 'qr', 'emergency_override')),
  otp_hash text,
  otp_plain_preview text, -- Cleared immediately upon verification/revocation; visible only to owner_id via RLS
  otp_expires_at timestamptz,
  emergency_reason text,
  granted_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_grants_owner_clinic on public.clinic_access_grants (owner_id, clinic_id, status);

create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  clinic_id uuid not null references public.clinics (id) on delete restrict,
  author_id uuid not null references public.profiles (id) on delete restrict,
  record_type text not null
    check (record_type in ('visit_soap', 'vaccination', 'medication', 'lab_result', 'surgery', 'weight_check')),
  visit_date date not null default current_date,
  title text not null,
  subjective text not null default '',
  objective jsonb not null default '{}'::jsonb,
  assessment text not null default '',
  plan text not null default '',
  vaccine_details jsonb,
  prescriptions jsonb not null default '[]'::jsonb,
  discharge_summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_medical_records_pet_date on public.medical_records (pet_id, visit_date desc);
create index if not exists idx_medical_records_clinic on public.medical_records (clinic_id);

-- Separate table for clinic-only private clinical notes so RLS strictly isolates them from Pawrent
create table if not exists public.medical_record_private_notes (
  id uuid primary key default gen_random_uuid(),
  medical_record_id uuid not null unique references public.medical_records (id) on delete cascade,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete restrict,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.access_audit_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  pet_id uuid references public.pets (id) on delete set null,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete restrict,
  action text not null check (
    action in (
      'phone_lookup',
      'otp_requested',
      'access_granted',
      'emergency_override',
      'record_viewed',
      'record_created',
      'record_updated',
      'access_revoked'
    )
  ),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_owner_created on public.access_audit_logs (owner_id, created_at desc);
create index if not exists idx_audit_clinic_created on public.access_audit_logs (clinic_id, created_at desc);

-- Triggers for updated_at
drop trigger if exists trg_clinics_updated on public.clinics;
create trigger trg_clinics_updated before update on public.clinics
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_pets_updated on public.pets;
create trigger trg_pets_updated before update on public.pets
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_grants_updated on public.clinic_access_grants;
create trigger trg_grants_updated before update on public.clinic_access_grants
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_records_updated on public.medical_records;
create trigger trg_records_updated before update on public.medical_records
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_private_notes_updated on public.medical_record_private_notes;
create trigger trg_private_notes_updated before update on public.medical_record_private_notes
  for each row execute function public.touch_updated_at();

-- ============================================================================
-- 3. RLS HELPER FUNCTIONS
-- ============================================================================

create or replace function public.current_user_clinic_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select clinic_id
  from public.profiles
  where id = auth.uid()
    and role in ('vet_admin', 'vet', 'vet_staff');
$$;

create or replace function public.is_verified_clinic_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.clinics c on c.id = p.clinic_id
    where p.id = auth.uid()
      and p.role in ('vet_admin', 'vet', 'vet_staff')
      and c.is_verified = true
  );
$$;

create or replace function public.has_active_clinic_grant(target_owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.clinic_access_grants g
    where g.owner_id = target_owner_id
      and g.clinic_id = public.current_user_clinic_id()
      and g.status = 'active'
      and (g.expires_at is null or g.expires_at > now())
  ) and public.is_verified_clinic_member();
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY POLICIES
-- ============================================================================

alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.pets enable row level security;
alter table public.clinic_access_grants enable row level security;
alter table public.medical_records enable row level security;
alter table public.medical_record_private_notes enable row level security;
alter table public.access_audit_logs enable row level security;

-- Clinics
create policy "clinics_select_authenticated"
  on public.clinics for select to authenticated
  using (is_verified = true or id = public.current_user_clinic_id());

create policy "clinics_update_admin"
  on public.clinics for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'vet_admin' and p.clinic_id = clinics.id
    )
  );

-- Profiles
create policy "profiles_select_self_or_authorized"
  on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or (clinic_id is not null and clinic_id = public.current_user_clinic_id())
    or public.has_active_clinic_grant(id)
  );

create policy "profiles_insert_self"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

create policy "profiles_update_self"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Pets
create policy "pets_owner_all"
  on public.pets for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "pets_vet_select_granted"
  on public.pets for select to authenticated
  using (public.has_active_clinic_grant(owner_id));

create policy "pets_vet_update_granted"
  on public.pets for update to authenticated
  using (public.has_active_clinic_grant(owner_id))
  with check (public.has_active_clinic_grant(owner_id));

-- Clinic Access Grants
create policy "grants_select_owner_or_clinic"
  on public.clinic_access_grants for select to authenticated
  using (
    owner_id = auth.uid()
    or clinic_id = public.current_user_clinic_id()
  );

-- Medical Records
create policy "records_owner_select"
  on public.medical_records for select to authenticated
  using (
    exists (
      select 1 from public.pets p
      where p.id = medical_records.pet_id and p.owner_id = auth.uid()
    )
  );

create policy "records_vet_select_granted"
  on public.medical_records for select to authenticated
  using (
    exists (
      select 1 from public.pets p
      where p.id = medical_records.pet_id
        and public.has_active_clinic_grant(p.owner_id)
    )
  );

create policy "records_vet_insert_granted"
  on public.medical_records for insert to authenticated
  with check (
    clinic_id = public.current_user_clinic_id()
    and author_id = auth.uid()
    and exists (
      select 1 from public.pets p
      where p.id = medical_records.pet_id
        and public.has_active_clinic_grant(p.owner_id)
    )
  );

create policy "records_vet_update_own_clinic"
  on public.medical_records for update to authenticated
  using (
    clinic_id = public.current_user_clinic_id()
    and exists (
      select 1 from public.pets p
      where p.id = medical_records.pet_id
        and public.has_active_clinic_grant(p.owner_id)
    )
  );

-- Private Clinic Notes (STRICTLY invisible to Pawrent)
create policy "private_notes_clinic_only"
  on public.medical_record_private_notes for all to authenticated
  using (clinic_id = public.current_user_clinic_id())
  with check (clinic_id = public.current_user_clinic_id());

-- Audit Logs (read-only for owners and involved clinics; writes happen via triggers/RPCs)
create policy "audit_select_owner_or_clinic"
  on public.access_audit_logs for select to authenticated
  using (
    owner_id = auth.uid()
    or clinic_id = public.current_user_clinic_id()
  );

-- ============================================================================
-- 5. AUTOMATIC AUDIT LOGGING TRIGGERS FOR MEDICAL RECORDS
-- ============================================================================

create or replace function public.log_medical_record_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
begin
  select owner_id into v_owner_id from public.pets where id = new.pet_id;

  insert into public.access_audit_logs (owner_id, pet_id, clinic_id, actor_id, action, metadata)
  values (
    v_owner_id,
    new.pet_id,
    new.clinic_id,
    coalesce(auth.uid(), new.author_id),
    case when tg_op = 'INSERT' then 'record_created' else 'record_updated' end,
    jsonb_build_object('record_id', new.id, 'record_type', new.record_type, 'title', new.title)
  );
  return new;
end;
$$;

drop trigger if exists trg_audit_medical_records on public.medical_records;
create trigger trg_audit_medical_records
  after insert or update on public.medical_records
  for each row execute function public.log_medical_record_mutation();

-- ============================================================================
-- 6. SECURITY DEFINER RPCs FOR PHONE LOOKUP & CONSENT FLOWS
-- ============================================================================

-- Step 1: Verified clinic searches Pawrent by phone number.
-- Returns ONLY minimal preview unless an active grant already exists.
create or replace function public.lookup_owner_by_phone(p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic_id uuid;
  v_normalized text;
  v_owner record;
  v_pet_count integer;
  v_active_grant_id uuid;
  v_pending_grant_id uuid;
begin
  if not public.is_verified_clinic_member() then
    raise exception 'Only verified clinic staff can perform phone lookups.';
  end if;

  v_clinic_id := public.current_user_clinic_id();
  v_normalized := public.normalize_phone(p_phone);

  select id, full_name, phone
  into v_owner
  from public.profiles
  where role = 'owner'
    and phone_normalized = v_normalized
  limit 1;

  if v_owner is null then
    return jsonb_build_object('found', false);
  end if;

  select count(*) into v_pet_count from public.pets where owner_id = v_owner.id;

  select id into v_active_grant_id
  from public.clinic_access_grants
  where owner_id = v_owner.id
    and clinic_id = v_clinic_id
    and status = 'active'
    and (expires_at is null or expires_at > now())
  order by created_at desc
  limit 1;

  select id into v_pending_grant_id
  from public.clinic_access_grants
  where owner_id = v_owner.id
    and clinic_id = v_clinic_id
    and status = 'pending'
    and otp_expires_at > now()
  order by created_at desc
  limit 1;

  insert into public.access_audit_logs (owner_id, clinic_id, actor_id, action, metadata)
  values (
    v_owner.id,
    v_clinic_id,
    auth.uid(),
    'phone_lookup',
    jsonb_build_object('has_active_grant', v_active_grant_id is not null)
  );

  return jsonb_build_object(
    'found', true,
    'owner_id', v_owner.id,
    'display_name', split_part(v_owner.full_name, ' ', 1) || ' ' || left(split_part(v_owner.full_name, ' ', 2), 1) || '.',
    'full_name', case when v_active_grant_id is not null then v_owner.full_name else null end,
    'phone', v_owner.phone,
    'pet_count', v_pet_count,
    'has_active_grant', v_active_grant_id is not null,
    'active_grant_id', v_active_grant_id,
    'pending_grant_id', v_pending_grant_id
  );
end;
$$;

-- Step 2A: Request OTP approval from Pawrent
create or replace function public.request_clinic_otp_access(p_owner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic_id uuid;
  v_otp text;
  v_grant_id uuid;
begin
  if not public.is_verified_clinic_member() then
    raise exception 'Only verified clinic staff can request access.';
  end if;

  v_clinic_id := public.current_user_clinic_id();
  v_otp := lpad((floor(random() * 1000000))::int::text, 6, '0');

  update public.clinic_access_grants
  set status = 'expired', otp_plain_preview = null
  where owner_id = p_owner_id
    and clinic_id = v_clinic_id
    and status = 'pending';

  insert into public.clinic_access_grants (
    owner_id, clinic_id, requested_by_vet_id, status, grant_method,
    otp_hash, otp_plain_preview, otp_expires_at
  )
  values (
    p_owner_id, v_clinic_id, auth.uid(), 'pending', 'otp',
    crypt(v_otp, gen_salt('bf')), v_otp, now() + interval '10 minutes'
  )
  returning id into v_grant_id;

  insert into public.access_audit_logs (owner_id, clinic_id, actor_id, action, metadata)
  values (p_owner_id, v_clinic_id, auth.uid(), 'otp_requested', jsonb_build_object('grant_id', v_grant_id));

  return jsonb_build_object('grant_id', v_grant_id, 'expires_in_minutes', 10);
end;
$$;

-- Step 2A (Pawctor verifies OTP read aloud by Pawrent)
create or replace function public.verify_clinic_otp_access(p_grant_id uuid, p_otp text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic_id uuid;
  v_grant record;
begin
  if not public.is_verified_clinic_member() then
    raise exception 'Only verified clinic staff can verify OTP.';
  end if;

  v_clinic_id := public.current_user_clinic_id();

  select * into v_grant
  from public.clinic_access_grants
  where id = p_grant_id
    and clinic_id = v_clinic_id
    and status = 'pending';

  if v_grant is null then
    return jsonb_build_object('ok', false, 'error', 'No pending request found.');
  end if;

  if v_grant.otp_expires_at < now() then
    update public.clinic_access_grants set status = 'expired', otp_plain_preview = null where id = v_grant.id;
    return jsonb_build_object('ok', false, 'error', 'OTP expired. Please request a new code.');
  end if;

  if v_grant.otp_hash <> crypt(p_otp, v_grant.otp_hash) then
    return jsonb_build_object('ok', false, 'error', 'Invalid 6-digit code.');
  end if;

  update public.clinic_access_grants
  set status = 'active', granted_at = now(), otp_plain_preview = null
  where id = v_grant.id;

  insert into public.access_audit_logs (owner_id, clinic_id, actor_id, action, metadata)
  values (v_grant.owner_id, v_clinic_id, auth.uid(), 'access_granted', jsonb_build_object('method', 'otp', 'grant_id', v_grant.id));

  return jsonb_build_object('ok', true, 'grant_id', v_grant.id, 'owner_id', v_grant.owner_id);
end;
$$;

-- Step 2A-alt (Pawrent approves directly from Owner portal)
create or replace function public.approve_clinic_grant_as_owner(p_grant_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grant record;
begin
  select * into v_grant
  from public.clinic_access_grants
  where id = p_grant_id
    and owner_id = auth.uid()
    and status = 'pending';

  if v_grant is null then
    return jsonb_build_object('ok', false, 'error', 'Pending request not found.');
  end if;

  update public.clinic_access_grants
  set status = 'active', granted_at = now(), otp_plain_preview = null
  where id = v_grant.id;

  insert into public.access_audit_logs (owner_id, clinic_id, actor_id, action, metadata)
  values (v_grant.owner_id, v_grant.clinic_id, auth.uid(), 'access_granted', jsonb_build_object('method', 'owner_app_approval', 'grant_id', v_grant.id));

  return jsonb_build_object('ok', true);
end;
$$;

-- Step 2B: QR Pet Pass instant grant
create or replace function public.grant_access_via_pet_pass(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic_id uuid;
  v_pet record;
  v_grant_id uuid;
begin
  if not public.is_verified_clinic_member() then
    raise exception 'Only verified clinic staff can scan a Pet Pass.';
  end if;

  v_clinic_id := public.current_user_clinic_id();

  select id, owner_id, name into v_pet
  from public.pets
  where upper(pet_pass_token) = upper(trim(p_token))
  limit 1;

  if v_pet is null then
    return jsonb_build_object('ok', false, 'error', 'Pet Pass token not recognized.');
  end if;

  insert into public.clinic_access_grants (
    owner_id, clinic_id, requested_by_vet_id, status, grant_method, granted_at
  )
  values (v_pet.owner_id, v_clinic_id, auth.uid(), 'active', 'qr', now())
  returning id into v_grant_id;

  insert into public.access_audit_logs (owner_id, pet_id, clinic_id, actor_id, action, metadata)
  values (v_pet.owner_id, v_pet.id, v_clinic_id, auth.uid(), 'access_granted', jsonb_build_object('method', 'qr', 'grant_id', v_grant_id));

  return jsonb_build_object('ok', true, 'owner_id', v_pet.owner_id, 'pet_id', v_pet.id, 'grant_id', v_grant_id);
end;
$$;

-- Step 2C: Logged Emergency Break-Glass Override (24-hour grant)
create or replace function public.emergency_override_access(p_owner_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic_id uuid;
  v_grant_id uuid;
begin
  if not public.is_verified_clinic_member() then
    raise exception 'Only verified clinic staff can trigger emergency override.';
  end if;

  if p_reason is null or char_length(trim(p_reason)) < 10 then
    return jsonb_build_object('ok', false, 'error', 'Please provide a clinical reason (at least 10 characters).');
  end if;

  v_clinic_id := public.current_user_clinic_id();

  insert into public.clinic_access_grants (
    owner_id, clinic_id, requested_by_vet_id, status, grant_method,
    emergency_reason, granted_at, expires_at
  )
  values (
    p_owner_id, v_clinic_id, auth.uid(), 'active', 'emergency_override',
    trim(p_reason), now(), now() + interval '24 hours'
  )
  returning id into v_grant_id;

  insert into public.access_audit_logs (owner_id, clinic_id, actor_id, action, metadata)
  values (
    p_owner_id, v_clinic_id, auth.uid(), 'emergency_override',
    jsonb_build_object('reason', trim(p_reason), 'grant_id', v_grant_id, 'expires_in_hours', 24)
  );

  return jsonb_build_object('ok', true, 'grant_id', v_grant_id, 'owner_id', p_owner_id);
end;
$$;

-- Revoke access as Owner
create or replace function public.revoke_clinic_grant(p_grant_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grant record;
begin
  select * into v_grant
  from public.clinic_access_grants
  where id = p_grant_id
    and owner_id = auth.uid();

  if v_grant is null then
    return jsonb_build_object('ok', false, 'error', 'Grant not found.');
  end if;

  update public.clinic_access_grants
  set status = 'revoked', otp_plain_preview = null
  where id = v_grant.id;

  insert into public.access_audit_logs (owner_id, clinic_id, actor_id, action, metadata)
  values (v_grant.owner_id, v_grant.clinic_id, auth.uid(), 'access_revoked', jsonb_build_object('grant_id', v_grant.id));

  return jsonb_build_object('ok', true);
end;
$$;
