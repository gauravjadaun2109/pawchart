import type {
  AuditLogEntry,
  Clinic,
  ClinicAccessGrant,
  MedicalRecord,
  Pet,
  Profile,
} from "./types";

export interface DemoDatabase {
  clinics: Clinic[];
  profiles: Profile[];
  pets: Pet[];
  grants: ClinicAccessGrant[];
  records: MedicalRecord[];
  privateNotes: Record<string, { clinic_id: string; notes: string }>;
  auditLogs: AuditLogEntry[];
}

export const DEMO_CLINIC_OAKRIDGE_ID = "11111111-1111-1111-1111-111111111111";
export const DEMO_CLINIC_HARBOR_ID = "22222222-2222-2222-2222-222222222222";

export const DEMO_OWNER_MAYA_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1";
export const DEMO_VET_ELENA_ID = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1";
export const DEMO_VET_MARCUS_ID = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2";

export function createInitialDemoDatabase(): DemoDatabase {
  const clinics: Clinic[] = [
    {
      id: DEMO_CLINIC_OAKRIDGE_ID,
      name: "Oakridge Veterinary Medical Center",
      license_number: "VET-CA-88421",
      phone: "+1 (415) 555-0192",
      address: "420 Oakridge Blvd, San Francisco, CA",
      is_verified: true,
    },
    {
      id: DEMO_CLINIC_HARBOR_ID,
      name: "Harbor 24/7 Pet Emergency & Specialty",
      license_number: "VET-CA-99104",
      phone: "+1 (415) 555-0148",
      address: "905 Embarcadero Way, San Francisco, CA",
      is_verified: true,
    },
  ];

  const profiles: Profile[] = [
    {
      id: DEMO_OWNER_MAYA_ID,
      role: "owner",
      full_name: "Maya Patel",
      phone: "+1 (415) 555-0134",
      email: "maya.patel@example.com",
      clinic_id: null,
      clinic: null,
    },
    {
      id: DEMO_VET_ELENA_ID,
      role: "vet",
      full_name: "Dr. Elena Vance, DVM",
      phone: "+1 (415) 555-0192",
      email: "elena.vance@oakridgevet.com",
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic: clinics[0],
    },
    {
      id: DEMO_VET_MARCUS_ID,
      role: "vet_admin",
      full_name: "Dr. Marcus Chen, DVM",
      phone: "+1 (415) 555-0148",
      email: "marcus.chen@harborer.com",
      clinic_id: DEMO_CLINIC_HARBOR_ID,
      clinic: clinics[1],
    },
  ];

  const pets: Pet[] = [
    {
      id: "pet-milo-001",
      owner_id: DEMO_OWNER_MAYA_ID,
      name: "Milo",
      species: "dog",
      breed: "Golden Retriever",
      date_of_birth: "2022-05-14",
      dob_estimated: false,
      sex: "neutered_male",
      weight_kg: 31.4,
      color_markings: "Warm golden coat with small white chest blaze",
      microchip_id: "985112004921847",
      blood_type: "DEA 1.1 Positive",
      allergies: ["Penicillin / Amoxicillin", "Chicken meal"],
      known_issues: ["Mild bilateral hip dysplasia", "Seasonal atopic dermatitis"],
      current_medications: [
        { name: "Apoquel", dosage: "16 mg", frequency: "Once daily with food" },
        { name: "Dasuquin Joint Chew", dosage: "1 chew", frequency: "Daily" },
      ],
      diet_notes: "Salmon & sweet potato kibble (2 cups AM / 2 cups PM). Strict no-chicken diet.",
      behavioral_notes: "Very friendly with staff; anxious during nail trims — prefers floor exams and peanut butter distraction.",
      insurance_provider: "Trupanion",
      insurance_policy_no: "TRP-8841209",
      emergency_contact_name: "Rohan Patel",
      emergency_contact_phone: "+1 (415) 555-0188",
      photo_url: "",
      pet_pass_token: "PAW-MILO-74",
      created_at: "2026-06-10T09:00:00Z",
      updated_at: "2026-11-18T16:20:00Z",
    },
    {
      id: "pet-luna-002",
      owner_id: DEMO_OWNER_MAYA_ID,
      name: "Luna",
      species: "cat",
      breed: "Domestic Shorthair",
      date_of_birth: "2024-03-01",
      dob_estimated: true,
      sex: "spayed_female",
      weight_kg: 4.3,
      color_markings: "Tuxedo black & white with white paws",
      microchip_id: "985112007742019",
      blood_type: "Type A",
      allergies: [],
      known_issues: ["Indoor-only; history of mild dental tartar"],
      current_medications: [],
      diet_notes: "Grain-free wet turkey pate (AM/PM) + measured indoor dry kibble.",
      behavioral_notes: "Shy around barking dogs — please use feline-only exam room and towel wrap gently.",
      insurance_provider: "Lemonade Pet",
      insurance_policy_no: "LEM-440219",
      emergency_contact_name: "Rohan Patel",
      emergency_contact_phone: "+1 (415) 555-0188",
      photo_url: "",
      pet_pass_token: "PAW-LUNA-29",
      created_at: "2026-07-02T11:30:00Z",
      updated_at: "2026-10-12T10:15:00Z",
    },
  ];

  const grants: ClinicAccessGrant[] = [
    {
      id: "grant-oakridge-001",
      owner_id: DEMO_OWNER_MAYA_ID,
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic_name: clinics[0].name,
      clinic_license: clinics[0].license_number,
      requested_by_vet_id: DEMO_VET_ELENA_ID,
      requested_by_name: profiles[1].full_name,
      status: "active",
      grant_method: "qr",
      otp_plain_preview: null,
      otp_expires_at: null,
      emergency_reason: null,
      granted_at: "2026-08-15T14:05:00Z",
      expires_at: null,
      created_at: "2026-08-15T14:05:00Z",
    },
  ];

  const records: MedicalRecord[] = [
    {
      id: "rec-001",
      pet_id: "pet-milo-001",
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic_name: clinics[0].name,
      author_id: DEMO_VET_ELENA_ID,
      author_name: profiles[1].full_name,
      record_type: "visit_soap",
      visit_date: "2026-11-18",
      title: "Autumn Allergy Flare & Wellness Recheck",
      subjective:
        "Owner reports increased paw licking and mild erythema over ventral abdomen for 5 days following park visits. Appetite and energy normal.",
      objective: {
        temp_c: 38.6,
        heart_rate_bpm: 88,
        resp_rate_rpm: 24,
        weight_kg: 31.4,
      },
      assessment:
        "Seasonal environmental atopic dermatitis flare; no secondary bacterial pyoderma detected on skin cytology. Mild bilateral hip stiffness on extension, stable.",
      plan:
        "Continue Apoquel 16 mg PO q24h. Add chlorhexidine soothing paw wipes after walks. Avoid beta-lactam antibiotics due to documented penicillin allergy. Recheck in 6 months.",
      vaccine_details: null,
      prescriptions: [
        {
          drug: "Apoquel (Oclacitinib)",
          dose: "16 mg tablet",
          frequency: "Once daily with food",
          duration: "90 days (3 refills)",
        },
        {
          drug: "Douxo S3 PYO Pads",
          dose: "Topical wipe",
          frequency: "Once daily between paws",
          duration: "14 days",
        },
      ],
      discharge_summary:
        "Milo had a mild seasonal allergy flare on his paws and belly, with no skin infection. Keep giving Apoquel once daily and wipe his paws after outdoor walks for the next 2 weeks. Weight is healthy at 31.4 kg.",
      created_at: "2026-11-18T16:20:00Z",
      updated_at: "2026-11-18T16:20:00Z",
    },
    {
      id: "rec-002",
      pet_id: "pet-milo-001",
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic_name: clinics[0].name,
      author_id: DEMO_VET_ELENA_ID,
      author_name: profiles[1].full_name,
      record_type: "vaccination",
      visit_date: "2026-08-15",
      title: "Rabies 3-Year Booster",
      subjective: "Presented for routine vaccination booster. Tolerated exam well.",
      objective: {
        temp_c: 38.4,
        heart_rate_bpm: 84,
        resp_rate_rpm: 22,
        weight_kg: 31.1,
      },
      assessment: "Healthy for immunization.",
      plan: "Administered 1.0 mL SQ right rear limb. Observe 15 minutes post-vaccine; no adverse reaction.",
      vaccine_details: {
        vaccine_name: "Nobivac 3-Rabies",
        batch_no: "NBV-26-4419A",
        next_due_date: "2029-08-15",
      },
      prescriptions: [],
      discharge_summary:
        "Milo received his 3-year Rabies booster with no side effects. Next booster is due August 15, 2029.",
      created_at: "2026-08-15T14:30:00Z",
      updated_at: "2026-08-15T14:30:00Z",
    },
    {
      id: "rec-003",
      pet_id: "pet-luna-002",
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic_name: clinics[0].name,
      author_id: DEMO_VET_ELENA_ID,
      author_name: profiles[1].full_name,
      record_type: "vaccination",
      visit_date: "2026-10-12",
      title: "FVRCP Core Feline Booster",
      subjective: "Annual indoor wellness exam and core FVRCP booster.",
      objective: {
        temp_c: 38.3,
        heart_rate_bpm: 162,
        resp_rate_rpm: 28,
        weight_kg: 4.3,
      },
      assessment: "Healthy young adult cat; grade 1 dental tartar on upper premolars.",
      plan: "Administered FVRCP SQ right forelimb. Recommend dental chew regimen and annual recheck.",
      vaccine_details: {
        vaccine_name: "PureVax Feline 3 (FVRCP)",
        batch_no: "PVX-26-0882C",
        next_due_date: "2027-10-12",
      },
      prescriptions: [],
      discharge_summary:
        "Luna is healthy at 4.3 kg and up to date on her FVRCP vaccine until October 12, 2027. Consider adding daily dental treats to slow mild tartar buildup.",
      created_at: "2026-10-12T10:15:00Z",
      updated_at: "2026-10-12T10:15:00Z",
    },
  ];

  const privateNotes: Record<string, { clinic_id: string; notes: string }> = {
    "rec-001": {
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      notes:
        "Internal staff note: Owner prefers SMS follow-ups over phone calls. Consider Cytopoint injection if spring flare worsens.",
    },
  };

  const auditLogs: AuditLogEntry[] = [
    {
      id: "audit-001",
      owner_id: DEMO_OWNER_MAYA_ID,
      pet_id: "pet-milo-001",
      pet_name: "Milo",
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic_name: clinics[0].name,
      actor_id: DEMO_VET_ELENA_ID,
      actor_name: profiles[1].full_name,
      action: "record_created",
      metadata: { record_type: "visit_soap", title: "Autumn Allergy Flare & Wellness Recheck" },
      created_at: "2026-11-18T16:20:00Z",
    },
    {
      id: "audit-002",
      owner_id: DEMO_OWNER_MAYA_ID,
      pet_id: "pet-luna-002",
      pet_name: "Luna",
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic_name: clinics[0].name,
      actor_id: DEMO_VET_ELENA_ID,
      actor_name: profiles[1].full_name,
      action: "record_created",
      metadata: { record_type: "vaccination", title: "FVRCP Core Feline Booster" },
      created_at: "2026-10-12T10:15:00Z",
    },
    {
      id: "audit-003",
      owner_id: DEMO_OWNER_MAYA_ID,
      pet_id: "pet-milo-001",
      pet_name: "Milo",
      clinic_id: DEMO_CLINIC_OAKRIDGE_ID,
      clinic_name: clinics[0].name,
      actor_id: DEMO_VET_ELENA_ID,
      actor_name: profiles[1].full_name,
      action: "access_granted",
      metadata: { method: "qr" },
      created_at: "2026-08-15T14:05:00Z",
    },
  ];

  return {
    clinics,
    profiles,
    pets,
    grants,
    records,
    privateNotes,
    auditLogs,
  };
}
