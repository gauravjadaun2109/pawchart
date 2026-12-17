-- PawChart Sample Clinic Seed Data (run after 0001_initial_schema.sql)
-- User accounts themselves are created via Supabase Auth signup in /auth.

insert into public.clinics (id, name, license_number, phone, address, is_verified)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Oakridge Veterinary Medical Center',
    'VET-CA-88421',
    '+1 (415) 555-0192',
    '420 Oakridge Blvd, San Francisco, CA',
    true
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'Harbor 24/7 Pet Emergency & Specialty',
    'VET-CA-99104',
    '+1 (415) 555-0148',
    '905 Embarcadero Way, San Francisco, CA',
    true
  )
on conflict (license_number) do nothing;
