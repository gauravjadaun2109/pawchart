export type UserRole = "owner" | "vet_admin" | "vet" | "vet_staff";

export type PetSpecies = "dog" | "cat" | "bird" | "rabbit" | "reptile" | "other";

export type PetSex =
  | "intact_male"
  | "neutered_male"
  | "intact_female"
  | "spayed_female"
  | "unknown";

export type GrantStatus = "pending" | "active" | "revoked" | "expired";
export type GrantMethod = "otp" | "qr" | "emergency_override";

export type MedicalRecordType =
  | "visit_soap"
  | "vaccination"
  | "medication"
  | "lab_result"
  | "surgery"
  | "weight_check";

export type AuditAction =
  | "phone_lookup"
  | "otp_requested"
  | "access_granted"
  | "emergency_override"
  | "record_viewed"
  | "record_created"
  | "record_updated"
  | "access_revoked";

export interface Clinic {
  id: string;
  name: string;
  license_number: string;
  phone: string;
  address: string;
  is_verified: boolean;
}

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string;
  email: string;
  clinic_id: string | null;
  clinic?: Clinic | null;
  avatar_url?: string;
  address?: string;
}

export interface MedicationEntry {
  name: string;
  dosage: string;
  frequency: string;
}

export interface Pet {
  id: string;
  owner_id: string;
  name: string;
  species: PetSpecies;
  breed: string;
  date_of_birth: string | null;
  dob_estimated: boolean;
  sex: PetSex;
  weight_kg: number | null;
  color_markings: string;
  microchip_id: string;
  blood_type: string;
  allergies: string[];
  known_issues: string[];
  current_medications: MedicationEntry[];
  diet_notes: string;
  behavioral_notes: string;
  insurance_provider: string;
  insurance_policy_no: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  photo_url: string;
  pet_pass_token: string;
  created_at: string;
  updated_at: string;
}

export type PetInput = Omit<Pet, "id" | "owner_id" | "pet_pass_token" | "created_at" | "updated_at">;

export interface ClinicAccessGrant {
  id: string;
  owner_id: string;
  clinic_id: string;
  clinic_name: string;
  clinic_license?: string;
  requested_by_vet_id: string | null;
  requested_by_name?: string;
  status: GrantStatus;
  grant_method: GrantMethod;
  otp_plain_preview?: string | null;
  otp_expires_at?: string | null;
  emergency_reason?: string | null;
  granted_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface VitalsObjective {
  temp_c?: number | null;
  heart_rate_bpm?: number | null;
  resp_rate_rpm?: number | null;
  weight_kg?: number | null;
}

export interface VaccineDetails {
  vaccine_name: string;
  batch_no: string;
  next_due_date: string;
}

export interface PrescriptionItem {
  drug: string;
  dose: string;
  frequency: string;
  duration: string;
}

export interface MedicalRecord {
  id: string;
  pet_id: string;
  clinic_id: string;
  clinic_name: string;
  author_id: string;
  author_name: string;
  record_type: MedicalRecordType;
  visit_date: string;
  title: string;
  subjective: string;
  objective: VitalsObjective;
  assessment: string;
  plan: string;
  vaccine_details: VaccineDetails | null;
  prescriptions: PrescriptionItem[];
  discharge_summary: string;
  /** Strictly populated ONLY when the viewer belongs to `clinic_id` (hidden from Pawrent). */
  private_clinic_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordInput {
  pet_id: string;
  record_type: MedicalRecordType;
  visit_date: string;
  title: string;
  subjective: string;
  objective: VitalsObjective;
  assessment: string;
  plan: string;
  vaccine_details: VaccineDetails | null;
  prescriptions: PrescriptionItem[];
  discharge_summary: string;
  private_clinic_notes: string;
}

export interface AuditLogEntry {
  id: string;
  owner_id: string;
  pet_id: string | null;
  pet_name?: string;
  clinic_id: string;
  clinic_name: string;
  actor_id: string;
  actor_name: string;
  action: AuditAction;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface PhoneLookupResult {
  found: boolean;
  owner_id?: string;
  display_name?: string;
  full_name?: string | null;
  phone?: string;
  pet_count?: number;
  has_active_grant?: boolean;
  active_grant_id?: string | null;
  pending_grant_id?: string | null;
}

export interface PatientWorkspaceBundle {
  owner: Pick<Profile, "id" | "full_name" | "phone" | "email">;
  grant: ClinicAccessGrant;
  pets: Pet[];
  recordsByPetId: Record<string, MedicalRecord[]>;
}

export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  return `+${digits}`;
}

export function isVetRole(role: UserRole): boolean {
  return role === "vet_admin" || role === "vet" || role === "vet_staff";
}

export function calculateAgeLabel(dob: string | null, estimated?: boolean): string {
  if (!dob) return "Age unknown";
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "Age unknown";
  const now = new Date();
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) return "Newborn";
  const prefix = estimated ? "~" : "";
  if (months < 12) return `${prefix}${months} mo`;
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (remMonths === 0) return `${prefix}${years} yr${years === 1 ? "" : "s"}`;
  return `${prefix}${years} yr${years === 1 ? "" : "s"} ${remMonths} mo`;
}

export function formatSexLabel(sex: PetSex): string {
  const labels: Record<PetSex, string> = {
    intact_male: "Male (Intact)",
    neutered_male: "Male (Neutered)",
    intact_female: "Female (Intact)",
    spayed_female: "Female (Spayed)",
    unknown: "Unknown",
  };
  return labels[sex] ?? "Unknown";
}

export function formatSpeciesLabel(species: PetSpecies): string {
  const labels: Record<PetSpecies, string> = {
    dog: "Dog",
    cat: "Cat",
    bird: "Bird",
    rabbit: "Rabbit",
    reptile: "Reptile",
    other: "Other",
  };
  return labels[species] ?? "Pet";
}

export function formatRecordTypeLabel(type: MedicalRecordType): string {
  const labels: Record<MedicalRecordType, string> = {
    visit_soap: "SOAP Exam",
    vaccination: "Vaccination",
    medication: "Medication",
    lab_result: "Lab Result",
    surgery: "Surgery / Procedure",
    weight_check: "Weight Check",
  };
  return labels[type] ?? type;
}

export function formatAuditActionLabel(action: AuditAction): string {
  const labels: Record<AuditAction, string> = {
    phone_lookup: "Phone number looked up",
    otp_requested: "OTP access requested",
    access_granted: "Clinic access granted",
    emergency_override: "Emergency override activated",
    record_viewed: "Medical chart viewed",
    record_created: "Medical record added",
    record_updated: "Medical record updated",
    access_revoked: "Clinic access revoked",
  };
  return labels[action] ?? action;
}

export function formatRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    owner: "Pet Owner",
    vet_admin: "Clinic Admin",
    vet: "Veterinarian (DVM)",
    vet_staff: "Vet Tech / Staff",
  };
  return labels[role] ?? role;
}
