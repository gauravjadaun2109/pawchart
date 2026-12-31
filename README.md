# PawChart — Portable Pet Health Records (Web + Supabase)

Dual-interface veterinary & pet-parent platform built with **Next.js (App Router, TypeScript, Tailwind CSS)** and **Supabase (PostgreSQL + Auth + Row-Level Security)**, structured to share the exact same backend with a future **iOS app**.

## Architecture

- **`Pawrent` — Pet Owner Portal (`/owner`)**
  - Register & manage multiple pets (Identity, DOB/estimated age, spay/neuter status, microchip, blood type, allergies, known conditions, ongoing medications, diet, behavioral/handling notes, insurance, emergency contact).
  - Scannable **QR Pet Pass** + human-readable check-in token per pet.
  - Approve or deny incoming clinic OTP access requests, and revoke any clinic's access immediately.
  - Immutable **Privacy & Audit Log** recording every phone lookup, consent grant, emergency override, and medical record change.
- **`Pawctor` — Verified Vet & Staff Portal (`/vet`)**
  - Search Pet Owners by **phone number** or **QR Pet Pass code**.
  - **Consent Gate** on first clinic visit: **6-digit Owner OTP**, **QR Pet Pass**, or a **logged 24-hour Emergency Break-Glass Override** (with mandatory clinical reason).
  - Pinned **Critical Alerts Banner** for drug/food allergies and behavioral handling warnings.
  - Structured **Medical Record Editor** (SOAP notes + vitals, vaccinations with lot/next-due date, prescriptions, pet-parent Discharge Summary, and strictly isolated **Clinic-Only Private Notes**).

## Quick Start (Interactive Demo Mode)

```bash
cd pawchart/web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without Supabase env vars set, PawChart runs in **Interactive Demo Mode** with pre-seeded accounts (`Maya Patel`, `Dr. Elena Vance`, and `Dr. Marcus Chen`) and full local persistence across tabs.

## Connecting Live Supabase (PostgreSQL + Auth + RLS)

1. Create a new project at [supabase.com](https://supabase.com).
2. Run `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL Editor, followed by `supabase/seed.sql` to create the initial verified clinics.
3. Copy `web/.env.example` to `web/.env.local` and fill in your credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Restart `npm run dev` — PawChart automatically switches from Demo Mode to Live Supabase.
