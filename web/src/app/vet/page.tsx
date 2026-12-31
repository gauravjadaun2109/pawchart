"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  KeyRound,
  Phone,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { MedicalRecordModal } from "@/components/MedicalRecordModal";
import { MedicalTimeline } from "@/components/MedicalTimeline";
import { ModalDialog } from "@/components/ModalDialog";
import { PhoneInput } from "@/components/PhoneInput";
import { TopNav } from "@/components/TopNav";
import {
  getAppMode,
  getCurrentProfile,
  getPatientWorkspaceBundle,
  grantAccessViaPetPass,
  listRecentClinicPatients,
  lookupOwnerByPhone,
  requestClinicOtpAccess,
  saveMedicalRecord,
  triggerEmergencyOverride,
  verifyClinicOtpAccess,
} from "@/lib/data-service";
import {
  calculateAgeLabel,
  formatSexLabel,
  formatSpeciesLabel,
  isVetRole,
  type ClinicAccessGrant,
  type MedicalRecord,
  type MedicalRecordInput,
  type PatientWorkspaceBundle,
  type PhoneLookupResult,
  type Profile,
} from "@/lib/types";

type ConsentMethodTab = "otp" | "qr" | "emergency";

export default function VetPortalPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Lookup & Recent Patients
  const [phoneQuery, setPhoneQuery] = useState("");
  const [petPassInput, setPetPassInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [recentPatients, setRecentPatients] = useState<
    Array<{
      owner_id: string;
      full_name: string;
      phone: string;
      pet_names: string[];
      grant_method: ClinicAccessGrant["grant_method"];
      granted_at: string | null;
    }>
  >([]);

  // Consent Gate Modal
  const [pendingLookup, setPendingLookup] = useState<PhoneLookupResult | null>(null);
  const [consentTab, setConsentTab] = useState<ConsentMethodTab>("otp");
  const [otpGrantId, setOtpGrantId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [demoOtpPreview, setDemoOtpPreview] = useState<string | null>(null);
  const [modalPetPass, setModalPetPass] = useState("");
  const [emergencyReason, setEmergencyReason] = useState("");
  const [consentBusy, setConsentBusy] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  // Active Patient Chart
  const [workspace, setWorkspace] = useState<PatientWorkspaceBundle | null>(null);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);

  // Medical Record Modal
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecord | null>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const mode = getAppMode();

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4500);
  };

  const loadWorkspace = useCallback(async (ownerId: string, focusPetId?: string) => {
    const bundle = await getPatientWorkspaceBundle(ownerId);
    setWorkspace(bundle);
    setSelectedPetId((prev) => {
      if (focusPetId && bundle.pets.some((p) => p.id === focusPetId)) return focusPetId;
      if (prev && bundle.pets.some((p) => p.id === prev)) return prev;
      return bundle.pets[0]?.id ?? null;
    });
  }, []);

  const loadClinicState = useCallback(async () => {
    try {
      const current = await getCurrentProfile();
      setProfile(current);
      if (!current) {
        setLoading(false);
        return;
      }
      if (!isVetRole(current.role)) {
        router.replace("/owner");
        return;
      }
      const recent = await listRecentClinicPatients();
      setRecentPatients(recent);
      if (workspace) {
        try {
          await loadWorkspace(workspace.owner.id);
        } catch {
          // Owner may have revoked access
          setWorkspace(null);
        }
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Failed to load clinic portal.");
    } finally {
      setLoading(false);
    }
  }, [router, workspace, loadWorkspace]);

  useEffect(() => {
    void loadClinicState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onSync = () => {
      void listRecentClinicPatients().then(setRecentPatients).catch(() => {});
      if (workspace) {
        void loadWorkspace(workspace.owner.id).catch(() => setWorkspace(null));
      }
    };
    window.addEventListener("storage", onSync);
    window.addEventListener("pawchart-db-updated", onSync);
    return () => {
      window.removeEventListener("storage", onSync);
      window.removeEventListener("pawchart-db-updated", onSync);
    };
  }, [workspace, loadWorkspace]);

  const handlePhoneSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneQuery.trim()) return;
    setSearching(true);
    setLookupError(null);
    try {
      const res = await lookupOwnerByPhone(phoneQuery);
      if (!res.found || !res.owner_id) {
        setLookupError(
          `No registered Pet Owner found for "${phoneQuery}". Try "+1 (415) 555-0134" in Demo Mode.`
        );
        return;
      }
      if (res.has_active_grant) {
        await loadWorkspace(res.owner_id);
        setRecentPatients(await listRecentClinicPatients());
        notify(`Loaded chart for ${res.full_name ?? res.display_name}.`);
      } else {
        setPendingLookup(res);
        setConsentTab("otp");
        setOtpGrantId(res.pending_grant_id ?? null);
        setOtpCode("");
        setDemoOtpPreview(null);
        setModalPetPass("");
        setEmergencyReason("");
        setConsentError(null);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Phone lookup failed.");
    } finally {
      setSearching(false);
    }
  };

  const handleDirectPetPassCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petPassInput.trim()) return;
    setSearching(true);
    setLookupError(null);
    try {
      const res = await grantAccessViaPetPass(petPassInput);
      await loadWorkspace(res.owner_id, res.pet_id);
      setRecentPatients(await listRecentClinicPatients());
      setPetPassInput("");
      notify("Pet Pass verified! Full medical chart unlocked.");
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Invalid Pet Pass code.");
    } finally {
      setSearching(false);
    }
  };

  const handleSendOtpRequest = async () => {
    if (!pendingLookup?.owner_id) return;
    setConsentBusy(true);
    setConsentError(null);
    try {
      const res = await requestClinicOtpAccess(pendingLookup.owner_id);
      setOtpGrantId(res.grant_id);
      setDemoOtpPreview(res.demo_otp ?? null);
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : "Could not send OTP request.");
    } finally {
      setConsentBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpGrantId) {
      setConsentError("Request an OTP code first.");
      return;
    }
    setConsentBusy(true);
    setConsentError(null);
    try {
      const res = await verifyClinicOtpAccess(otpGrantId, otpCode);
      setPendingLookup(null);
      await loadWorkspace(res.owner_id);
      setRecentPatients(await listRecentClinicPatients());
      notify("OTP verified! Clinic access granted.");
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setConsentBusy(false);
    }
  };

  const handleVerifyModalPetPass = async (e: React.FormEvent) => {
    e.preventDefault();
    setConsentBusy(true);
    setConsentError(null);
    try {
      const res = await grantAccessViaPetPass(modalPetPass);
      setPendingLookup(null);
      await loadWorkspace(res.owner_id, res.pet_id);
      setRecentPatients(await listRecentClinicPatients());
      notify("QR Pet Pass verified! Clinic access granted.");
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : "Pet Pass verification failed.");
    } finally {
      setConsentBusy(false);
    }
  };

  const handleEmergencyOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingLookup?.owner_id) return;
    setConsentBusy(true);
    setConsentError(null);
    try {
      const res = await triggerEmergencyOverride(pendingLookup.owner_id, emergencyReason);
      setPendingLookup(null);
      await loadWorkspace(res.owner_id);
      setRecentPatients(await listRecentClinicPatients());
      notify("24-hour Emergency Override activated & logged in owner's audit trail.");
    } catch (err) {
      setConsentError(err instanceof Error ? err.message : "Emergency override failed.");
    } finally {
      setConsentBusy(false);
    }
  };

  const handleSaveMedicalRecord = async (
    input: MedicalRecordInput,
    existingRecordId?: string
  ) => {
    await saveMedicalRecord(input, existingRecordId);
    if (workspace) {
      await loadWorkspace(workspace.owner.id, input.pet_id);
    }
    notify(
      existingRecordId
        ? "Medical record updated and synced to Pet Owner."
        : "New medical record published to pet chart and audit log."
    );
  };

  const activePet =
    workspace?.pets.find((p) => p.id === selectedPetId) ?? workspace?.pets[0] ?? null;
  const activeRecords =
    activePet && workspace ? workspace.recordsByPetId[activePet.id] ?? [] : [];

  if (loading) {
    return (
      <div className="min-h-dvh">
        <TopNav profile={profile} />
        <main className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          Loading Verified Clinic workspace...
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-dvh">
        <TopNav profile={null} />
        <main className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <Stethoscope className="mx-auto h-10 w-10 text-teal-700" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              Vet &amp; Staff Portal Sign-In
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Sign in with your verified clinic account to look up Pet Owners by phone number or
              QR Pet Pass and update medical charts.
            </p>
            <Link
              href="/auth?role=vet"
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
            >
              Sign in to Clinic Portal
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-16">
      <TopNav profile={profile} onProfileChanged={() => void loadClinicState()} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Live feedback */}
        <div role="status" aria-live="polite" className="mb-4">
          {statusMessage ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          ) : null}
        </div>

        {/* Clinic Header + Search Bar */}
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-lg">
          <div className="paw-hero-gradient px-6 py-5 text-white sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#bfe37f]">
                    Pawctor • Verified Clinic Portal
                  </span>
                  {profile.clinic?.is_verified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#bfe37f]/20 px-2.5 py-0.5 text-xs font-bold text-[#bfe37f] ring-1 ring-[#bfe37f]/40">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified • {profile.clinic.license_number}
                    </span>
                  ) : null}
                </div>
                <h1 className="mt-2 font-serif text-2xl font-bold tracking-tight text-white">
                  {profile.clinic?.name ?? "Veterinary Workspace"}
                </h1>
              </div>
              <p className="text-xs text-slate-200">
                Every lookup and chart edit is automatically logged in the Pet Owner&apos;s audit
                trail.
              </p>
            </div>
          </div>

          <div className="p-6 sm:px-8">
          <search className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
            <form onSubmit={handlePhoneSearch} className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="owner-phone-search"
                  className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#003451]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#218dcc]" aria-hidden="true" />
                  <span>Lookup Pet Owner by Phone Number</span>
                </label>
                <PhoneInput
                  id="owner-phone-search"
                  name="phone"
                  required
                  value={phoneQuery}
                  onChange={setPhoneQuery}
                  placeholder="98765 43210"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="paw-btn-lime inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Find Owner</span>
              </button>
            </form>

            <form
              onSubmit={handleDirectPetPassCheckIn}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label
                  htmlFor="pet-pass-search"
                  className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#003451]"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#218dcc]" aria-hidden="true" />
                  <span>Or Check In via QR Pet Pass Code</span>
                </label>
                <input
                  id="pet-pass-search"
                  name="pet_pass"
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={petPassInput}
                  onChange={(e) => setPetPassInput(e.target.value)}
                  placeholder="e.g., PAW-MILO-74"
                  className="paw-input font-mono uppercase"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="paw-btn-navy inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>Check In</span>
              </button>
            </form>
          </search>

          {lookupError ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              {lookupError}
            </div>
          ) : null}
          </div>
        </section>

        {/* Main Workspace Split: Recent Patients + Active Patient Chart */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[19rem_1fr]">
          {/* Recent Authorized Patients */}
          <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs h-fit">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-700">
              <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Authorized Patients ({recentPatients.length})</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Pet owners who have an active consent grant with {profile.clinic?.name}.
            </p>

            {recentPatients.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                No active patient grants yet. Search a phone number above (try{" "}
                <button
                  type="button"
                  onClick={() => setPhoneQuery("+1 (415) 555-0134")}
                  className="font-mono font-bold text-teal-800 underline"
                >
                  +1 (415) 555-0134
                </button>
                ) to test the consent flow.
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {recentPatients.map((p) => {
                  const isActive = workspace?.owner.id === p.owner_id;
                  return (
                    <li key={p.owner_id}>
                      <button
                        type="button"
                        onClick={() => void loadWorkspace(p.owner_id)}
                        className={`w-full rounded-2xl border p-3.5 text-left transition ${
                          isActive
                            ? "border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/15"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">{p.full_name}</span>
                          {p.grant_method === "emergency_override" ? (
                            <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-800">
                              ER 24h
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-600">{p.phone}</p>
                        <p className="mt-1.5 text-xs font-medium text-teal-800">
                          Pets: {p.pet_names.join(", ") || "None yet"}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {/* Active Patient Chart */}
          <div>
            {!workspace ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Stethoscope className="mx-auto h-10 w-10 text-teal-700" aria-hidden="true" />
                <h2 className="mt-4 text-lg font-extrabold text-slate-900">
                  Search a Pet Owner to open a chart
                </h2>
                <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
                  Enter a Pet Owner&apos;s phone number or QR Pet Pass above. First-time clinic
                  visits require Owner OTP/QR approval—or a logged Emergency Override for urgent
                  ER triage.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Owner Banner & Pet Switcher */}
                <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Pet Owner
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            workspace.grant.grant_method === "emergency_override"
                              ? "bg-rose-100 text-rose-900"
                              : "bg-emerald-100 text-emerald-900"
                          }`}
                        >
                          Access Active via {workspace.grant.grant_method.replace("_", " ")}
                        </span>
                      </div>
                      <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                        {workspace.owner.full_name}
                      </h2>
                      <p className="text-xs text-slate-600">
                        {workspace.owner.phone} • {workspace.owner.email}
                      </p>
                    </div>

                    {activePet ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRecord(null);
                          setRecordModalOpen(true);
                        }}
                        className="paw-btn-lime inline-flex min-h-12 items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                      >
                        <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
                        <span>Add Medical Record</span>
                      </button>
                    ) : null}
                  </div>

                  {/* Multi-pet tabs */}
                  {workspace.pets.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      {workspace.pets.map((pet) => {
                        const selected = activePet?.id === pet.id;
                        return (
                          <button
                            key={pet.id}
                            type="button"
                            onClick={() => setSelectedPetId(pet.id)}
                            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                              selected
                                ? "bg-slate-900 text-white shadow-xs"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            <span>{pet.name}</span>
                            <span className="text-xs font-medium opacity-80">
                              ({formatSpeciesLabel(pet.species)})
                            </span>
                            {pet.allergies.length > 0 ? (
                              <span className="h-2 w-2 rounded-full bg-rose-500" aria-label="Has allergies" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </section>

                {/* Active Pet Critical Alerts + Clinical Profile + Timeline */}
                {activePet ? (
                  <>
                    {/* CRITICAL ALERTS BANNER */}
                    {activePet.allergies.length > 0 || activePet.behavioral_notes ? (
                      <section
                        aria-label="Critical clinical alerts"
                        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                      >
                        {activePet.allergies.length > 0 ? (
                          <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4">
                            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-900">
                              <ShieldAlert className="h-4 w-4 text-rose-700" aria-hidden="true" />
                              Allergies — Critical Alert
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {activePet.allergies.map((a) => (
                                <span
                                  key={a}
                                  className="rounded-lg bg-rose-700 px-2.5 py-1 text-xs font-bold text-white"
                                >
                                  {a}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}

                        {activePet.behavioral_notes ? (
                          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4">
                            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-950">
                              <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                              Handling &amp; Behavioral Flag
                            </p>
                            <p className="mt-1.5 text-xs font-medium leading-relaxed text-amber-950">
                              {activePet.behavioral_notes}
                            </p>
                          </div>
                        ) : null}
                      </section>
                    ) : null}

                    {/* Pet Clinical Summary Card */}
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xl font-extrabold text-slate-900">
                          {activePet.name} — {activePet.breed}
                        </h3>
                        <span className="font-mono text-xs text-slate-500">
                          Pet Pass: {activePet.pet_pass_token}
                        </span>
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <dt className="font-bold uppercase tracking-wider text-slate-500">
                            Age / DOB
                          </dt>
                          <dd className="mt-1 font-semibold text-slate-900">
                            {calculateAgeLabel(activePet.date_of_birth, activePet.dob_estimated)}
                            {activePet.date_of_birth ? ` (${activePet.date_of_birth})` : ""}
                          </dd>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <dt className="font-bold uppercase tracking-wider text-slate-500">
                            Sex
                          </dt>
                          <dd className="mt-1 font-semibold text-slate-900">
                            {formatSexLabel(activePet.sex)}
                          </dd>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <dt className="font-bold uppercase tracking-wider text-slate-500">
                            Latest Weight
                          </dt>
                          <dd className="mt-1 font-semibold text-slate-900">
                            {activePet.weight_kg != null ? `${activePet.weight_kg} kg` : "Not recorded"}
                          </dd>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <dt className="font-bold uppercase tracking-wider text-slate-500">
                            Microchip / Blood
                          </dt>
                          <dd className="mt-1 font-mono font-semibold text-slate-900">
                            {activePet.microchip_id || "—"}
                            {activePet.blood_type ? ` • ${activePet.blood_type}` : ""}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                        <div className="rounded-xl border border-slate-200 p-3">
                          <span className="font-bold uppercase tracking-wider text-slate-500">
                            Known Issues
                          </span>
                          <p className="mt-1 text-slate-800">
                            {activePet.known_issues.length > 0
                              ? activePet.known_issues.join(" • ")
                              : "None listed"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-3">
                          <span className="font-bold uppercase tracking-wider text-slate-500">
                            Current Medications
                          </span>
                          {activePet.current_medications.length > 0 ? (
                            <ul className="mt-1 space-y-0.5 text-slate-800">
                              {activePet.current_medications.map((m, i) => (
                                <li key={i}>
                                  <strong>{m.name}</strong> {m.dosage} — {m.frequency}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-slate-800">None listed</p>
                          )}
                        </div>
                        <div className="rounded-xl border border-slate-200 p-3">
                          <span className="font-bold uppercase tracking-wider text-slate-500">
                            Diet &amp; Emergency Contact
                          </span>
                          <p className="mt-1 text-slate-800">{activePet.diet_notes || "—"}</p>
                          {activePet.emergency_contact_name ? (
                            <p className="mt-1 font-semibold text-slate-700">
                              Emergency: {activePet.emergency_contact_name} (
                              {activePet.emergency_contact_phone})
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </section>

                    {/* Medical Records Timeline */}
                    <section>
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-lg font-extrabold text-slate-900">
                          Medical History ({activeRecords.length})
                        </h3>
                      </div>
                      <MedicalTimeline
                        records={activeRecords}
                        viewerMode="vet"
                        viewerClinicId={profile.clinic_id}
                        onEditRecord={(rec) => {
                          setEditingRecord(rec);
                          setRecordModalOpen(true);
                        }}
                      />
                    </section>
                  </>
                ) : (
                  <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                    This owner has not registered any pets yet.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* CONSENT GATE MODAL */}
      <ModalDialog
        open={Boolean(pendingLookup)}
        onClose={() => setPendingLookup(null)}
        title="Owner Consent Required to Unlock Records"
        subtitle={
          pendingLookup
            ? `Found ${pendingLookup.display_name} (${pendingLookup.phone}) • ${pendingLookup.pet_count} registered pet(s). Full medical records stay locked until verified.`
            : undefined
        }
      >
        {pendingLookup ? (
          <div className="space-y-5">
            {consentError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {consentError}
              </div>
            ) : null}

            {/* Consent Method Tabs */}
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setConsentTab("otp");
                  setConsentError(null);
                }}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition ${
                  consentTab === "otp"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Owner OTP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConsentTab("qr");
                  setConsentError(null);
                }}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition ${
                  consentTab === "qr"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>QR Pet Pass</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConsentTab("emergency");
                  setConsentError(null);
                }}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition ${
                  consentTab === "emergency"
                    ? "bg-rose-700 text-white shadow-2xs"
                    : "text-rose-800 hover:bg-rose-100/70"
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Emergency</span>
              </button>
            </div>

            {/* Option A: Owner OTP */}
            {consentTab === "otp" ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Send a 6-digit verification request to <strong>{pendingLookup.display_name}</strong>.
                  The owner can either tap <em>Approve</em> on their phone or read the 6-digit code
                  aloud for you to enter below.
                </p>

                {!otpGrantId ? (
                  <button
                    type="button"
                    disabled={consentBusy}
                    onClick={() => void handleSendOtpRequest()}
                    className="min-h-12 w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {consentBusy ? "Sending request..." : "Send 6-Digit OTP Request"}
                  </button>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    {mode === "demo" && demoOtpPreview ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
                        <strong>Demo Mode Helper:</strong> The request is now live in Maya&apos;s
                        Owner Portal! You can switch to Maya to approve it, or enter the generated
                        code{" "}
                        <code className="rounded bg-amber-200 px-1.5 py-0.5 font-mono text-sm font-extrabold">
                          {demoOtpPreview}
                        </code>{" "}
                        below.
                      </div>
                    ) : null}

                    <div>
                      <label
                        htmlFor="clinic-otp-input"
                        className="mb-1 block text-sm font-semibold text-slate-800"
                      >
                        6-Digit Verification Code
                      </label>
                      <p id="clinic-otp-hint" className="mb-2 text-xs text-slate-500">
                        Enter the 6-digit code provided by the pet owner (expires in 10 minutes).
                      </p>
                      <input
                        id="clinic-otp-input"
                        name="otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="\d{6}"
                        maxLength={6}
                        aria-describedby="clinic-otp-hint"
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        className="paw-input paw-otp-input"
                        autoFocus
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => void handleSendOtpRequest()}
                        className="text-xs font-bold text-teal-800 hover:underline"
                      >
                        Resend code
                      </button>
                      <button
                        type="submit"
                        disabled={consentBusy}
                        className="min-h-12 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                      >
                        {consentBusy ? "Verifying..." : "Verify & Unlock Chart"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : null}

            {/* Option B: QR Pet Pass */}
            {consentTab === "qr" ? (
              <form onSubmit={handleVerifyModalPetPass} className="space-y-4">
                <div>
                  <label
                    htmlFor="modal-pet-pass"
                    className="mb-1 block text-sm font-semibold text-slate-800"
                  >
                    Pet Pass Token
                  </label>
                  <p id="modal-pass-hint" className="mb-2 text-xs text-slate-500">
                    Scan or type the token printed below the pet owner&apos;s QR Pet Pass (e.g.,{" "}
                    <code className="font-mono">PAW-MILO-74</code>).
                  </p>
                  <input
                    id="modal-pet-pass"
                    type="text"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-describedby="modal-pass-hint"
                    required
                    value={modalPetPass}
                    onChange={(e) => setModalPetPass(e.target.value)}
                    placeholder="PAW-MILO-74"
                    className="paw-input font-mono uppercase"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={consentBusy}
                  className="min-h-12 w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {consentBusy ? "Verifying..." : "Verify Pet Pass & Unlock Chart"}
                </button>
              </form>
            ) : null}

            {/* Option C: Emergency Break-Glass Override */}
            {consentTab === "emergency" ? (
              <form onSubmit={handleEmergencyOverride} className="space-y-4">
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900">
                  <strong>Audited Break-Glass Access:</strong> Use only when immediate medical
                  triage is required and the owner cannot approve OTP/QR. Grants{" "}
                  <strong>24-hour temporary access</strong> and permanently notifies the owner in
                  their Privacy &amp; Audit Log.
                </div>
                <div>
                  <label
                    htmlFor="er-reason"
                    className="mb-1 block text-sm font-semibold text-slate-800"
                  >
                    Clinical Justification <span aria-hidden="true" className="text-rose-600">*</span>
                  </label>
                  <p id="er-reason-hint" className="mb-1.5 text-xs text-slate-500">
                    Minimum 10 characters. This exact text is shown to the pet owner.
                  </p>
                  <textarea
                    id="er-reason"
                    required
                    minLength={10}
                    aria-describedby="er-reason-hint"
                    value={emergencyReason}
                    onChange={(e) => setEmergencyReason(e.target.value)}
                    placeholder="e.g., Acute toxin ingestion triage — owner unreachable by phone; checking drug allergies before treatment."
                    className="paw-textarea"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={consentBusy}
                  className="min-h-12 w-full rounded-xl bg-rose-700 px-5 py-3 text-sm font-bold text-white hover:bg-rose-800 disabled:opacity-60"
                >
                  {consentBusy
                    ? "Activating Emergency Override..."
                    : "Activate Logged 24h Emergency Override"}
                </button>
              </form>
            ) : null}
          </div>
        ) : null}
      </ModalDialog>

      {/* ADD / EDIT MEDICAL RECORD MODAL */}
      {activePet ? (
        <MedicalRecordModal
          open={recordModalOpen}
          onClose={() => setRecordModalOpen(false)}
          pet={activePet}
          existingRecord={editingRecord}
          onSave={handleSaveMedicalRecord}
        />
      ) : null}
    </div>
  );
}
