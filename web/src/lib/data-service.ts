"use client";

import {
  createInitialDemoDatabase,
  DEMO_CLINIC_HARBOR_ID,
  DEMO_CLINIC_OAKRIDGE_ID,
  DEMO_OWNER_MAYA_ID,
  DEMO_VET_ELENA_ID,
  DEMO_VET_MARCUS_ID,
  type DemoDatabase,
} from "./demo-seed";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "./supabase/client";
import {
  isVetRole,
  normalizePhone,
  type AuditLogEntry,
  type Clinic,
  type ClinicAccessGrant,
  type MedicalRecord,
  type MedicalRecordInput,
  type PatientWorkspaceBundle,
  type Pet,
  type PetInput,
  type PhoneLookupResult,
  type Profile,
  type UserRole,
} from "./types";

const DEMO_DB_KEY = "pawchart_demo_db_v1";
const DEMO_SESSION_KEY = "pawchart_demo_session_v1";

function randomId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function generatePetPassToken(petName: string): string {
  const clean = petName.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4) || "PET";
  const rand = Math.floor(10 + Math.random() * 90);
  return `PAW-${clean}-${rand}`;
}

function generateSixDigitOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function loadDemoDb(): DemoDatabase {
  if (typeof window === "undefined") return createInitialDemoDatabase();
  const raw = window.localStorage.getItem(DEMO_DB_KEY);
  if (!raw) {
    const initial = createInitialDemoDatabase();
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    const initial = createInitialDemoDatabase();
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
}

function saveDemoDb(db: DemoDatabase): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  window.dispatchEvent(new CustomEvent("pawchart-db-updated"));
}

function getDemoSessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(DEMO_SESSION_KEY);
}

function setDemoSessionUserId(id: string | null): void {
  if (typeof window === "undefined") return;
  if (id) {
    window.localStorage.setItem(DEMO_SESSION_KEY, id);
  } else {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  }
  window.dispatchEvent(new CustomEvent("pawchart-db-updated"));
}

export function resetDemoDatabase(): void {
  if (typeof window === "undefined") return;
  const fresh = createInitialDemoDatabase();
  window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(fresh));
  window.dispatchEvent(new CustomEvent("pawchart-db-updated"));
}

export const DEMO_QUICK_ACCOUNTS = [
  {
    id: DEMO_OWNER_MAYA_ID,
    label: "Maya Patel (Pawrent — Pet Owner)",
    detail: "+1 (415) 555-0134 • 2 pets (Milo & Luna)",
    role: "owner" as UserRole,
  },
  {
    id: DEMO_VET_ELENA_ID,
    label: "Dr. Elena Vance (Pawctor — Primary Vet)",
    detail: "Oakridge Veterinary • Already has active access to Maya",
    role: "vet" as UserRole,
  },
  {
    id: DEMO_VET_MARCUS_ID,
    label: "Dr. Marcus Chen (Pawctor — ER Vet)",
    detail: "Harbor 24/7 Pet ER • No grant yet (great for testing OTP/QR/Emergency)",
    role: "vet_admin" as UserRole,
  },
];

export function getAppMode(): "supabase" | "demo" {
  return isSupabaseConfigured() ? "supabase" : "demo";
}

export async function getCurrentProfile(): Promise<Profile | null> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data: userData } = await sb.auth.getUser();
    const user = userData.user;
    if (!user) return null;

    const { data: profile, error: fetchError } = await sb
      .from("profiles")
      .select("*, clinic:clinics(*)")
      .eq("id", user.id)
      .maybeSingle();

    if (fetchError) {
      throw new Error(`Could not load profile: ${fetchError.message}`);
    }

    if (profile) {
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const typed = profile as Profile;
      return {
        ...typed,
        avatar_url:
          typed.avatar_url ||
          (typeof meta.avatar_url === "string" ? meta.avatar_url : ""),
        address:
          typed.address ||
          (typeof meta.address === "string" ? meta.address : ""),
      };
    }

    // Self-heal: if auth user exists (e.g., created before the DB trigger was installed
    // or confirmed email after signup) but public.profiles row is missing, create it now.
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const rawRole = typeof meta.role === "string" ? meta.role : "owner";
    const safeRole: UserRole =
      rawRole === "vet_admin" || rawRole === "vet" || rawRole === "vet_staff"
        ? rawRole
        : "owner";
    const fallbackName =
      typeof meta.full_name === "string" && meta.full_name.trim()
        ? meta.full_name.trim()
        : (user.email ?? "PawChart User").split("@")[0];
    const fallbackPhone =
      typeof meta.phone === "string" && meta.phone.trim()
        ? meta.phone.trim()
        : `+1${user.id.replace(/\D/g, "").slice(0, 10).padEnd(10, "0")}`;
    const clinicId =
      isVetRole(safeRole) && typeof meta.clinic_id === "string" && meta.clinic_id
        ? meta.clinic_id
        : null;

    const { error: insertError } = await sb.from("profiles").upsert(
      {
        id: user.id,
        role: safeRole,
        full_name: fallbackName,
        phone: fallbackPhone,
        email: (user.email ?? "").toLowerCase(),
        clinic_id: clinicId,
      },
      { onConflict: "id" }
    );

    if (insertError) {
      throw new Error(`Could not create profile: ${insertError.message}`);
    }

    const { data: createdProfile, error: reloadError } = await sb
      .from("profiles")
      .select("*, clinic:clinics(*)")
      .eq("id", user.id)
      .maybeSingle();

    if (reloadError) {
      throw new Error(`Could not load newly created profile: ${reloadError.message}`);
    }

    return (createdProfile as Profile | null) ?? null;
  }

  const db = loadDemoDb();
  const userId = getDemoSessionUserId();
  if (!userId) return null;
  const found = db.profiles.find((p) => p.id === userId);
  if (!found) return null;
  const clinic = found.clinic_id
    ? db.clinics.find((c) => c.id === found.clinic_id) ?? null
    : null;
  return { ...found, clinic };
}

export async function listVerifiedClinics(): Promise<Clinic[]> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data } = await sb
      .from("clinics")
      .select("*")
      .eq("is_verified", true)
      .order("name");
    return (data as Clinic[] | null) ?? [];
  }
  return loadDemoDb().clinics.filter((c) => c.is_verified);
}

export async function signInDemoQuickAccount(userId: string): Promise<Profile> {
  const db = loadDemoDb();
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) throw new Error("Demo account not found.");
  setDemoSessionUserId(profile.id);
  const clinic = profile.clinic_id
    ? db.clinics.find((c) => c.id === profile.clinic_id) ?? null
    : null;
  return { ...profile, clinic };
}

export async function signInWithEmail(email: string, password: string): Promise<Profile> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const profile = await getCurrentProfile();
    if (!profile) throw new Error("Profile record missing for this account.");
    return profile;
  }

  const db = loadDemoDb();
  const found = db.profiles.find(
    (p) => p.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (!found) {
    throw new Error(
      "No demo account with that email. Use one of the Quick Demo buttons below or register a new account."
    );
  }
  setDemoSessionUserId(found.id);
  const clinic = found.clinic_id
    ? db.clinics.find((c) => c.id === found.clinic_id) ?? null
    : null;
  return { ...found, clinic };
}

export async function registerAccount(params: {
  role: UserRole;
  full_name: string;
  phone: string;
  email: string;
  password: string;
  clinic_id?: string | null;
}): Promise<Profile> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const clinicId = isVetRole(params.role) ? params.clinic_id ?? null : null;
    const { data, error } = await sb.auth.signUp({
      email: params.email.trim().toLowerCase(),
      password: params.password,
      options: {
        data: {
          role: params.role,
          full_name: params.full_name.trim(),
          phone: params.phone.trim(),
          clinic_id: clinicId,
        },
      },
    });
    if (error || !data.user) {
      throw new Error(error?.message ?? "Unable to create account.");
    }

    // If the user has an active session, ensure the profile row exists (handles projects
    // where the DB trigger hasn't been installed yet).
    if (data.session) {
      const { error: profileError } = await sb.from("profiles").upsert(
        {
          id: data.user.id,
          role: params.role,
          full_name: params.full_name.trim(),
          phone: params.phone.trim(),
          email: params.email.trim().toLowerCase(),
          clinic_id: clinicId,
        },
        { onConflict: "id" }
      );
      if (profileError) throw new Error(profileError.message);
      const profile = await getCurrentProfile();
      if (profile) return profile;
    }

    throw new Error(
      "Account created! Check your email to confirm your address, then sign in (or turn off Confirm Email in Supabase Auth settings for instant sign-in)."
    );
  }

  const db = loadDemoDb();
  const normalized = normalizePhone(params.phone);
  if (!normalized) throw new Error("Please enter a valid phone number.");

  if (
    params.role === "owner" &&
    db.profiles.some(
      (p) => p.role === "owner" && normalizePhone(p.phone) === normalized
    )
  ) {
    throw new Error("A Pet Owner account with this phone number already exists.");
  }

  if (
    db.profiles.some(
      (p) => p.email.toLowerCase() === params.email.trim().toLowerCase()
    )
  ) {
    throw new Error("An account with this email already exists.");
  }

  const clinicId = isVetRole(params.role)
    ? params.clinic_id || DEMO_CLINIC_HARBOR_ID
    : null;
  const clinic = clinicId
    ? db.clinics.find((c) => c.id === clinicId) ?? null
    : null;

  const newProfile: Profile = {
    id: randomId("user"),
    role: params.role,
    full_name: params.full_name.trim(),
    phone: params.phone.trim(),
    email: params.email.trim().toLowerCase(),
    clinic_id: clinicId,
    clinic,
  };
  db.profiles.push(newProfile);
  saveDemoDb(db);
  setDemoSessionUserId(newProfile.id);
  return newProfile;
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    await sb.auth.signOut();
    return;
  }
  setDemoSessionUserId(null);
}

export async function updateCurrentProfile(updates: {
  full_name: string;
  phone: string;
  avatar_url: string;
  address: string;
}): Promise<Profile> {
  const current = await getCurrentProfile();
  if (!current) throw new Error("You must be signed in to update your account.");

  const trimmedName = updates.full_name.trim();
  const trimmedPhone = updates.phone.trim();
  if (!trimmedName) throw new Error("Full name is required.");
  if (!trimmedPhone) throw new Error("Phone number is required.");

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();

    // Always mirror into auth user_metadata so avatar & address work even if 0003 migration hasn't been run yet
    await sb.auth.updateUser({
      data: {
        full_name: trimmedName,
        phone: trimmedPhone,
        avatar_url: updates.avatar_url,
        address: updates.address.trim(),
      },
    });

    // Attempt full update including optional avatar_url & address columns
    const { error: fullErr } = await sb
      .from("profiles")
      .update({
        full_name: trimmedName,
        phone: trimmedPhone,
        avatar_url: updates.avatar_url,
        address: updates.address.trim(),
      })
      .eq("id", current.id);

    if (fullErr) {
      // If 0003 migration columns don't exist yet, update core columns cleanly
      const missingCol =
        fullErr.message.includes("avatar_url") || fullErr.message.includes("address");
      if (!missingCol) {
        throw new Error(fullErr.message);
      }
      const { error: baseErr } = await sb
        .from("profiles")
        .update({
          full_name: trimmedName,
          phone: trimmedPhone,
        })
        .eq("id", current.id);
      if (baseErr) throw new Error(baseErr.message);
    }

    const refreshed = await getCurrentProfile();
    if (!refreshed) throw new Error("Unable to reload updated profile.");
    return refreshed;
  }

  const db = loadDemoDb();
  const normalized = normalizePhone(trimmedPhone);
  if (
    current.role === "owner" &&
    db.profiles.some(
      (p) =>
        p.id !== current.id &&
        p.role === "owner" &&
        normalizePhone(p.phone) === normalized
    )
  ) {
    throw new Error("Another Pet Owner account already uses this phone number.");
  }

  const idx = db.profiles.findIndex((p) => p.id === current.id);
  if (idx === -1) throw new Error("Profile not found.");

  db.profiles[idx] = {
    ...db.profiles[idx],
    full_name: trimmedName,
    phone: trimmedPhone,
    avatar_url: updates.avatar_url,
    address: updates.address.trim(),
  };
  saveDemoDb(db);
  return {
    ...db.profiles[idx],
    clinic: current.clinic ?? null,
  };
}

// ============================================================================
// PAWRENT (PET OWNER) OPERATIONS
// ============================================================================

export async function getOwnerDashboardData(): Promise<{
  pets: Pet[];
  recordsByPetId: Record<string, MedicalRecord[]>;
  grants: ClinicAccessGrant[];
  auditLogs: AuditLogEntry[];
}> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "owner") {
    throw new Error("Pet Owner session required.");
  }

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data: petsData, error: petsErr } = await sb
      .from("pets")
      .select("*")
      .eq("owner_id", profile.id)
      .order("created_at", { ascending: false });
    if (petsErr) throw new Error(petsErr.message);

    const pets = (petsData as Pet[] | null) ?? [];
    const petIds = pets.map((p) => p.id);

    const recordsByPetId: Record<string, MedicalRecord[]> = {};
    if (petIds.length > 0) {
      const { data: recData } = await sb
        .from("medical_records")
        .select("*, clinic:clinics(name), author:profiles(full_name)")
        .in("pet_id", petIds)
        .order("visit_date", { ascending: false });
      for (const row of (recData ?? []) as Array<Record<string, unknown>>) {
        const rec: MedicalRecord = {
          ...(row as unknown as MedicalRecord),
          clinic_name: (row.clinic as { name?: string } | null)?.name ?? "Verified Clinic",
          author_name: (row.author as { full_name?: string } | null)?.full_name ?? "Veterinarian",
        };
        recordsByPetId[rec.pet_id] = recordsByPetId[rec.pet_id] ?? [];
        recordsByPetId[rec.pet_id].push(rec);
      }
    }

    const { data: grantRows } = await sb
      .from("clinic_access_grants")
      .select("*, clinic:clinics(name, license_number), requester:profiles!clinic_access_grants_requested_by_vet_id_fkey(full_name)")
      .eq("owner_id", profile.id)
      .order("created_at", { ascending: false });

    const grants: ClinicAccessGrant[] = ((grantRows ?? []) as Array<Record<string, unknown>>).map(
      (g) => ({
        ...(g as unknown as ClinicAccessGrant),
        clinic_name: (g.clinic as { name?: string } | null)?.name ?? "Clinic",
        clinic_license: (g.clinic as { license_number?: string } | null)?.license_number,
        requested_by_name: (g.requester as { full_name?: string } | null)?.full_name,
      })
    );

    const { data: auditRows } = await sb
      .from("access_audit_logs")
      .select("*, clinic:clinics(name), actor:profiles(full_name), pet:pets(name)")
      .eq("owner_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50);

    const auditLogs: AuditLogEntry[] = ((auditRows ?? []) as Array<Record<string, unknown>>).map(
      (a) => ({
        ...(a as unknown as AuditLogEntry),
        clinic_name: (a.clinic as { name?: string } | null)?.name ?? "Clinic",
        actor_name: (a.actor as { full_name?: string } | null)?.full_name ?? "Clinic Staff",
        pet_name: (a.pet as { name?: string } | null)?.name,
      })
    );

    return { pets, recordsByPetId, grants, auditLogs };
  }

  const db = loadDemoDb();
  const pets = db.pets
    .filter((p) => p.owner_id === profile.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const recordsByPetId: Record<string, MedicalRecord[]> = {};
  for (const pet of pets) {
    // Strictly omit private_clinic_notes for Pawrent (mirrors Supabase RLS)
    recordsByPetId[pet.id] = db.records
      .filter((r) => r.pet_id === pet.id)
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date))
      .map((r) => ({ ...r, private_clinic_notes: undefined }));
  }

  const grants = db.grants
    .filter((g) => g.owner_id === profile.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const auditLogs = db.auditLogs
    .filter((a) => a.owner_id === profile.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return { pets, recordsByPetId, grants, auditLogs };
}

export async function savePet(input: PetInput, existingPetId?: string): Promise<Pet> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "owner") {
    throw new Error("Only Pet Owners can create or edit pet profiles.");
  }

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    if (existingPetId) {
      const { data, error } = await sb
        .from("pets")
        .update({ ...input })
        .eq("id", existingPetId)
        .eq("owner_id", profile.id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return data as Pet;
    }
    const { data, error } = await sb
      .from("pets")
      .insert({ ...input, owner_id: profile.id })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Pet;
  }

  const db = loadDemoDb();
  const now = new Date().toISOString();

  if (existingPetId) {
    const idx = db.pets.findIndex(
      (p) => p.id === existingPetId && p.owner_id === profile.id
    );
    if (idx === -1) throw new Error("Pet not found.");
    const updated: Pet = {
      ...db.pets[idx],
      ...input,
      updated_at: now,
    };
    db.pets[idx] = updated;
    saveDemoDb(db);
    return updated;
  }

  const created: Pet = {
    ...input,
    id: randomId("pet"),
    owner_id: profile.id,
    pet_pass_token: generatePetPassToken(input.name),
    created_at: now,
    updated_at: now,
  };
  db.pets.unshift(created);
  saveDemoDb(db);
  return created;
}

export async function deletePet(petId: string): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "owner") {
    throw new Error("Pet Owner session required.");
  }

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { error } = await sb
      .from("pets")
      .delete()
      .eq("id", petId)
      .eq("owner_id", profile.id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = loadDemoDb();
  db.pets = db.pets.filter((p) => !(p.id === petId && p.owner_id === profile.id));
  db.records = db.records.filter((r) => r.pet_id !== petId);
  saveDemoDb(db);
}

export async function approveClinicGrantAsOwner(grantId: string): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "owner") {
    throw new Error("Pet Owner session required.");
  }

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc("approve_clinic_grant_as_owner", {
      p_grant_id: grantId,
    });
    if (error) throw new Error(error.message);
    if (data && data.ok === false) throw new Error(data.error ?? "Unable to approve grant.");
    return;
  }

  const db = loadDemoDb();
  const grant = db.grants.find(
    (g) => g.id === grantId && g.owner_id === profile.id && g.status === "pending"
  );
  if (!grant) throw new Error("Pending request not found.");
  const now = new Date().toISOString();
  grant.status = "active";
  grant.granted_at = now;
  grant.otp_plain_preview = null;

  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: profile.id,
    pet_id: null,
    clinic_id: grant.clinic_id,
    clinic_name: grant.clinic_name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "access_granted",
    metadata: { method: "owner_app_approval", grant_id: grant.id },
    created_at: now,
  });
  saveDemoDb(db);
}

export async function revokeClinicGrant(grantId: string): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "owner") {
    throw new Error("Pet Owner session required.");
  }

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc("revoke_clinic_grant", {
      p_grant_id: grantId,
    });
    if (error) throw new Error(error.message);
    if (data && data.ok === false) throw new Error(data.error ?? "Unable to revoke access.");
    return;
  }

  const db = loadDemoDb();
  const grant = db.grants.find(
    (g) => g.id === grantId && g.owner_id === profile.id
  );
  if (!grant) throw new Error("Clinic grant not found.");
  grant.status = "revoked";
  grant.otp_plain_preview = null;

  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: profile.id,
    pet_id: null,
    clinic_id: grant.clinic_id,
    clinic_name: grant.clinic_name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "access_revoked",
    metadata: { grant_id: grant.id },
    created_at: new Date().toISOString(),
  });
  saveDemoDb(db);
}

// ============================================================================
// PAWCTOR (VET & CLINIC STAFF) OPERATIONS
// ============================================================================

function requireVerifiedVet(profile: Profile | null): asserts profile is Profile & {
  clinic_id: string;
  clinic: Clinic;
} {
  if (!profile || !isVetRole(profile.role)) {
    throw new Error("Verified Veterinarian / Clinic Staff session required.");
  }
  if (!profile.clinic_id || !profile.clinic?.is_verified) {
    throw new Error("Your clinic must be verified before looking up pet records.");
  }
}

export async function lookupOwnerByPhone(phoneQuery: string): Promise<PhoneLookupResult> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc("lookup_owner_by_phone", {
      p_phone: phoneQuery,
    });
    if (error) throw new Error(error.message);
    return data as PhoneLookupResult;
  }

  const db = loadDemoDb();
  const target = normalizePhone(phoneQuery);
  if (!target) return { found: false };

  const owner = db.profiles.find(
    (p) => p.role === "owner" && normalizePhone(p.phone) === target
  );
  if (!owner) return { found: false };

  const now = new Date();
  const petCount = db.pets.filter((p) => p.owner_id === owner.id).length;
  const activeGrant = db.grants.find(
    (g) =>
      g.owner_id === owner.id &&
      g.clinic_id === profile.clinic_id &&
      g.status === "active" &&
      (!g.expires_at || new Date(g.expires_at) > now)
  );
  const pendingGrant = db.grants.find(
    (g) =>
      g.owner_id === owner.id &&
      g.clinic_id === profile.clinic_id &&
      g.status === "pending" &&
      (!g.otp_expires_at || new Date(g.otp_expires_at) > now)
  );

  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: owner.id,
    pet_id: null,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "phone_lookup",
    metadata: { has_active_grant: Boolean(activeGrant) },
    created_at: now.toISOString(),
  });
  saveDemoDb(db);

  const parts = owner.full_name.trim().split(/\s+/);
  const displayName =
    parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0];

  return {
    found: true,
    owner_id: owner.id,
    display_name: displayName,
    full_name: activeGrant ? owner.full_name : null,
    phone: owner.phone,
    pet_count: petCount,
    has_active_grant: Boolean(activeGrant),
    active_grant_id: activeGrant?.id ?? null,
    pending_grant_id: pendingGrant?.id ?? null,
  };
}

export async function requestClinicOtpAccess(
  ownerId: string
): Promise<{ grant_id: string; demo_otp?: string }> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc("request_clinic_otp_access", {
      p_owner_id: ownerId,
    });
    if (error) throw new Error(error.message);
    return { grant_id: (data as { grant_id: string }).grant_id };
  }

  const db = loadDemoDb();
  const now = new Date();
  for (const g of db.grants) {
    if (
      g.owner_id === ownerId &&
      g.clinic_id === profile.clinic_id &&
      g.status === "pending"
    ) {
      g.status = "expired";
      g.otp_plain_preview = null;
    }
  }

  const otp = generateSixDigitOtp();
  const grant: ClinicAccessGrant = {
    id: randomId("grant"),
    owner_id: ownerId,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    clinic_license: profile.clinic.license_number,
    requested_by_vet_id: profile.id,
    requested_by_name: profile.full_name,
    status: "pending",
    grant_method: "otp",
    otp_plain_preview: otp,
    otp_expires_at: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
    emergency_reason: null,
    granted_at: null,
    expires_at: null,
    created_at: now.toISOString(),
  };

  db.grants.unshift(grant);
  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: ownerId,
    pet_id: null,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "otp_requested",
    metadata: { grant_id: grant.id },
    created_at: now.toISOString(),
  });
  saveDemoDb(db);
  return { grant_id: grant.id, demo_otp: otp };
}

export async function verifyClinicOtpAccess(
  grantId: string,
  otpCode: string
): Promise<{ owner_id: string }> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc("verify_clinic_otp_access", {
      p_grant_id: grantId,
      p_otp: otpCode.trim(),
    });
    if (error) throw new Error(error.message);
    const res = data as { ok: boolean; error?: string; owner_id?: string };
    if (!res.ok || !res.owner_id) throw new Error(res.error ?? "Invalid OTP code.");
    return { owner_id: res.owner_id };
  }

  const db = loadDemoDb();
  const grant = db.grants.find(
    (g) => g.id === grantId && g.clinic_id === profile.clinic_id && g.status === "pending"
  );
  if (!grant) throw new Error("No pending OTP request found.");
  if (grant.otp_expires_at && new Date(grant.otp_expires_at) < new Date()) {
    grant.status = "expired";
    grant.otp_plain_preview = null;
    saveDemoDb(db);
    throw new Error("This OTP code has expired. Please request a new one.");
  }
  if (grant.otp_plain_preview !== otpCode.trim()) {
    throw new Error("Invalid 6-digit code. Please double-check with the pet owner.");
  }

  const now = new Date().toISOString();
  grant.status = "active";
  grant.granted_at = now;
  grant.otp_plain_preview = null;

  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: grant.owner_id,
    pet_id: null,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "access_granted",
    metadata: { method: "otp", grant_id: grant.id },
    created_at: now,
  });
  saveDemoDb(db);
  return { owner_id: grant.owner_id };
}

export async function grantAccessViaPetPass(
  token: string
): Promise<{ owner_id: string; pet_id: string }> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc("grant_access_via_pet_pass", {
      p_token: token.trim(),
    });
    if (error) throw new Error(error.message);
    const res = data as { ok: boolean; error?: string; owner_id?: string; pet_id?: string };
    if (!res.ok || !res.owner_id || !res.pet_id) {
      throw new Error(res.error ?? "Pet Pass code not recognized.");
    }
    return { owner_id: res.owner_id, pet_id: res.pet_id };
  }

  const db = loadDemoDb();
  const clean = token.trim().toUpperCase();
  const pet = db.pets.find((p) => p.pet_pass_token.toUpperCase() === clean);
  if (!pet) {
    throw new Error("Pet Pass token not found. Example demo tokens: PAW-MILO-74 or PAW-LUNA-29.");
  }

  const now = new Date().toISOString();
  const existing = db.grants.find(
    (g) =>
      g.owner_id === pet.owner_id &&
      g.clinic_id === profile.clinic_id &&
      g.status === "active"
  );

  if (!existing) {
    db.grants.unshift({
      id: randomId("grant"),
      owner_id: pet.owner_id,
      clinic_id: profile.clinic_id,
      clinic_name: profile.clinic.name,
      clinic_license: profile.clinic.license_number,
      requested_by_vet_id: profile.id,
      requested_by_name: profile.full_name,
      status: "active",
      grant_method: "qr",
      otp_plain_preview: null,
      otp_expires_at: null,
      emergency_reason: null,
      granted_at: now,
      expires_at: null,
      created_at: now,
    });
  }

  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: pet.owner_id,
    pet_id: pet.id,
    pet_name: pet.name,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "access_granted",
    metadata: { method: "qr", token: clean },
    created_at: now,
  });
  saveDemoDb(db);
  return { owner_id: pet.owner_id, pet_id: pet.id };
}

export async function triggerEmergencyOverride(
  ownerId: string,
  reason: string
): Promise<{ owner_id: string }> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  const trimmed = reason.trim();
  if (trimmed.length < 10) {
    throw new Error("Please enter a clinical reason (at least 10 characters).");
  }

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc("emergency_override_access", {
      p_owner_id: ownerId,
      p_reason: trimmed,
    });
    if (error) throw new Error(error.message);
    const res = data as { ok: boolean; error?: string; owner_id?: string };
    if (!res.ok || !res.owner_id) {
      throw new Error(res.error ?? "Emergency override failed.");
    }
    return { owner_id: res.owner_id };
  }

  const db = loadDemoDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const grant: ClinicAccessGrant = {
    id: randomId("grant"),
    owner_id: ownerId,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    clinic_license: profile.clinic.license_number,
    requested_by_vet_id: profile.id,
    requested_by_name: profile.full_name,
    status: "active",
    grant_method: "emergency_override",
    otp_plain_preview: null,
    otp_expires_at: null,
    emergency_reason: trimmed,
    granted_at: now.toISOString(),
    expires_at: expiresAt,
    created_at: now.toISOString(),
  };

  db.grants.unshift(grant);
  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: ownerId,
    pet_id: null,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "emergency_override",
    metadata: { reason: trimmed, expires_in_hours: 24, grant_id: grant.id },
    created_at: now.toISOString(),
  });
  saveDemoDb(db);
  return { owner_id: ownerId };
}

export async function listRecentClinicPatients(): Promise<
  Array<{
    owner_id: string;
    full_name: string;
    phone: string;
    pet_names: string[];
    grant_method: ClinicAccessGrant["grant_method"];
    granted_at: string | null;
  }>
> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data: grants } = await sb
      .from("clinic_access_grants")
      .select("owner_id, grant_method, granted_at, owner:profiles!clinic_access_grants_owner_id_fkey(full_name, phone)")
      .eq("clinic_id", profile.clinic_id)
      .eq("status", "active")
      .order("granted_at", { ascending: false });

    const rows = (grants ?? []) as Array<Record<string, unknown>>;
    const results = [];
    for (const row of rows) {
      const ownerId = row.owner_id as string;
      const { data: pets } = await sb
        .from("pets")
        .select("name")
        .eq("owner_id", ownerId);
      const ownerObj = row.owner as { full_name?: string; phone?: string } | null;
      results.push({
        owner_id: ownerId,
        full_name: ownerObj?.full_name ?? "Pet Owner",
        phone: ownerObj?.phone ?? "",
        pet_names: ((pets ?? []) as Array<{ name: string }>).map((p) => p.name),
        grant_method: row.grant_method as ClinicAccessGrant["grant_method"],
        granted_at: (row.granted_at as string | null) ?? null,
      });
    }
    return results;
  }

  const db = loadDemoDb();
  const now = new Date();
  const activeGrants = db.grants.filter(
    (g) =>
      g.clinic_id === profile.clinic_id &&
      g.status === "active" &&
      (!g.expires_at || new Date(g.expires_at) > now)
  );

  const seen = new Set<string>();
  const out = [];
  for (const grant of activeGrants) {
    if (seen.has(grant.owner_id)) continue;
    seen.add(grant.owner_id);
    const owner = db.profiles.find((p) => p.id === grant.owner_id);
    if (!owner) continue;
    const petNames = db.pets
      .filter((p) => p.owner_id === owner.id)
      .map((p) => p.name);
    out.push({
      owner_id: owner.id,
      full_name: owner.full_name,
      phone: owner.phone,
      pet_names: petNames,
      grant_method: grant.grant_method,
      granted_at: grant.granted_at,
    });
  }
  return out;
}

export async function getPatientWorkspaceBundle(
  ownerId: string
): Promise<PatientWorkspaceBundle> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data: grant } = await sb
      .from("clinic_access_grants")
      .select("*, clinic:clinics(name, license_number)")
      .eq("owner_id", ownerId)
      .eq("clinic_id", profile.clinic_id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (!grant) throw new Error("Access grant is missing or has been revoked by the owner.");

    const { data: owner } = await sb
      .from("profiles")
      .select("id, full_name, phone, email")
      .eq("id", ownerId)
      .single();

    if (!owner) throw new Error("Owner profile not accessible.");

    const { data: petsData } = await sb
      .from("pets")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true });

    const pets = (petsData as Pet[] | null) ?? [];
    const petIds = pets.map((p) => p.id);
    const recordsByPetId: Record<string, MedicalRecord[]> = {};

    if (petIds.length > 0) {
      const { data: recRows } = await sb
        .from("medical_records")
        .select(
          "*, clinic:clinics(name), author:profiles(full_name), private_note:medical_record_private_notes(notes)"
        )
        .in("pet_id", petIds)
        .order("visit_date", { ascending: false });

      for (const row of (recRows ?? []) as Array<Record<string, unknown>>) {
        const pn = row.private_note as { notes?: string } | Array<{ notes?: string }> | null;
        const privateText = Array.isArray(pn) ? pn[0]?.notes : pn?.notes;
        const rec: MedicalRecord = {
          ...(row as unknown as MedicalRecord),
          clinic_name: (row.clinic as { name?: string } | null)?.name ?? "Clinic",
          author_name: (row.author as { full_name?: string } | null)?.full_name ?? "Vet",
          private_clinic_notes: privateText ?? "",
        };
        recordsByPetId[rec.pet_id] = recordsByPetId[rec.pet_id] ?? [];
        recordsByPetId[rec.pet_id].push(rec);
      }
    }

    return {
      owner: owner as Pick<Profile, "id" | "full_name" | "phone" | "email">,
      grant: {
        ...(grant as unknown as ClinicAccessGrant),
        clinic_name: profile.clinic.name,
      },
      pets,
      recordsByPetId,
    };
  }

  const db = loadDemoDb();
  const now = new Date();
  const grant = db.grants.find(
    (g) =>
      g.owner_id === ownerId &&
      g.clinic_id === profile.clinic_id &&
      g.status === "active" &&
      (!g.expires_at || new Date(g.expires_at) > now)
  );
  if (!grant) {
    throw new Error("Active access grant required. Request OTP, scan Pet Pass, or use Emergency Override.");
  }

  const owner = db.profiles.find((p) => p.id === ownerId);
  if (!owner) throw new Error("Pet owner not found.");

  const pets = db.pets
    .filter((p) => p.owner_id === ownerId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const recordsByPetId: Record<string, MedicalRecord[]> = {};
  for (const pet of pets) {
    recordsByPetId[pet.id] = db.records
      .filter((r) => r.pet_id === pet.id)
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date))
      .map((r) => {
        const priv = db.privateNotes[r.id];
        return {
          ...r,
          // Strictly isolate private clinic notes to the authoring clinic
          private_clinic_notes:
            priv && priv.clinic_id === profile.clinic_id ? priv.notes : undefined,
        };
      });
  }

  return {
    owner: {
      id: owner.id,
      full_name: owner.full_name,
      phone: owner.phone,
      email: owner.email,
    },
    grant,
    pets,
    recordsByPetId,
  };
}

export async function saveMedicalRecord(
  input: MedicalRecordInput,
  existingRecordId?: string
): Promise<MedicalRecord> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const payload = {
      pet_id: input.pet_id,
      clinic_id: profile.clinic_id,
      author_id: profile.id,
      record_type: input.record_type,
      visit_date: input.visit_date,
      title: input.title.trim(),
      subjective: input.subjective.trim(),
      objective: input.objective,
      assessment: input.assessment.trim(),
      plan: input.plan.trim(),
      vaccine_details: input.vaccine_details,
      prescriptions: input.prescriptions,
      discharge_summary: input.discharge_summary.trim(),
    };

    let savedId = existingRecordId;
    if (existingRecordId) {
      const { data, error } = await sb
        .from("medical_records")
        .update(payload)
        .eq("id", existingRecordId)
        .eq("clinic_id", profile.clinic_id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      savedId = (data as { id: string }).id;
    } else {
      const { data, error } = await sb
        .from("medical_records")
        .insert(payload)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      savedId = (data as { id: string }).id;
    }

    if (savedId && input.private_clinic_notes.trim()) {
      await sb.from("medical_record_private_notes").upsert(
        {
          medical_record_id: savedId,
          clinic_id: profile.clinic_id,
          author_id: profile.id,
          notes: input.private_clinic_notes.trim(),
        },
        { onConflict: "medical_record_id" }
      );
    }

    if (input.objective.weight_kg && input.objective.weight_kg > 0) {
      await sb
        .from("pets")
        .update({ weight_kg: input.objective.weight_kg })
        .eq("id", input.pet_id);
    }

    return {
      ...payload,
      id: savedId!,
      clinic_name: profile.clinic.name,
      author_name: profile.full_name,
      private_clinic_notes: input.private_clinic_notes.trim(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  const db = loadDemoDb();
  const pet = db.pets.find((p) => p.id === input.pet_id);
  if (!pet) throw new Error("Pet not found.");

  const now = new Date();
  const hasGrant = db.grants.some(
    (g) =>
      g.owner_id === pet.owner_id &&
      g.clinic_id === profile.clinic_id &&
      g.status === "active" &&
      (!g.expires_at || new Date(g.expires_at) > now)
  );
  if (!hasGrant) {
    throw new Error("Clinic access grant has expired or been revoked.");
  }

  const nowIso = now.toISOString();
  let record: MedicalRecord;

  if (existingRecordId) {
    const idx = db.records.findIndex(
      (r) => r.id === existingRecordId && r.clinic_id === profile.clinic_id
    );
    if (idx === -1) {
      throw new Error("You can only edit medical records authored by your clinic.");
    }
    record = {
      ...db.records[idx],
      record_type: input.record_type,
      visit_date: input.visit_date,
      title: input.title.trim(),
      subjective: input.subjective.trim(),
      objective: input.objective,
      assessment: input.assessment.trim(),
      plan: input.plan.trim(),
      vaccine_details: input.vaccine_details,
      prescriptions: input.prescriptions,
      discharge_summary: input.discharge_summary.trim(),
      updated_at: nowIso,
    };
    db.records[idx] = record;
  } else {
    record = {
      id: randomId("rec"),
      pet_id: input.pet_id,
      clinic_id: profile.clinic_id,
      clinic_name: profile.clinic.name,
      author_id: profile.id,
      author_name: profile.full_name,
      record_type: input.record_type,
      visit_date: input.visit_date,
      title: input.title.trim(),
      subjective: input.subjective.trim(),
      objective: input.objective,
      assessment: input.assessment.trim(),
      plan: input.plan.trim(),
      vaccine_details: input.vaccine_details,
      prescriptions: input.prescriptions,
      discharge_summary: input.discharge_summary.trim(),
      created_at: nowIso,
      updated_at: nowIso,
    };
    db.records.unshift(record);
  }

  if (input.private_clinic_notes.trim()) {
    db.privateNotes[record.id] = {
      clinic_id: profile.clinic_id,
      notes: input.private_clinic_notes.trim(),
    };
  } else if (
    db.privateNotes[record.id] &&
    db.privateNotes[record.id].clinic_id === profile.clinic_id
  ) {
    delete db.privateNotes[record.id];
  }

  // Keep pet's latest recorded weight synchronized when vitals include weight
  if (input.objective.weight_kg && input.objective.weight_kg > 0) {
    pet.weight_kg = input.objective.weight_kg;
    pet.updated_at = nowIso;
  }

  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: pet.owner_id,
    pet_id: pet.id,
    pet_name: pet.name,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: existingRecordId ? "record_updated" : "record_created",
    metadata: {
      record_id: record.id,
      record_type: record.record_type,
      title: record.title,
    },
    created_at: nowIso,
  });

  saveDemoDb(db);
  return {
    ...record,
    private_clinic_notes: input.private_clinic_notes.trim(),
  };
}

export async function updatePetClinicalBaselineAsVet(
  petId: string,
  updates: {
    weight_kg?: number | null;
    allergies?: string[];
    known_issues?: string[];
    behavioral_notes?: string;
  }
): Promise<Pet> {
  const profile = await getCurrentProfile();
  requireVerifiedVet(profile);

  if (isSupabaseConfigured()) {
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb
      .from("pets")
      .update(updates)
      .eq("id", petId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Pet;
  }

  const db = loadDemoDb();
  const pet = db.pets.find((p) => p.id === petId);
  if (!pet) throw new Error("Pet not found.");
  Object.assign(pet, updates, { updated_at: new Date().toISOString() });
  db.auditLogs.unshift({
    id: randomId("audit"),
    owner_id: pet.owner_id,
    pet_id: pet.id,
    pet_name: pet.name,
    clinic_id: profile.clinic_id,
    clinic_name: profile.clinic.name,
    actor_id: profile.id,
    actor_name: profile.full_name,
    action: "record_updated",
    metadata: { title: "Updated clinical baseline (allergies/weight/notes)" },
    created_at: new Date().toISOString(),
  });
  saveDemoDb(db);
  return pet;
}

export { DEMO_CLINIC_OAKRIDGE_ID, DEMO_CLINIC_HARBOR_ID };
