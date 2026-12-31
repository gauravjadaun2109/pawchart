"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Edit3,
  HeartPulse,
  History,
  PawPrint,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { MedicalTimeline } from "@/components/MedicalTimeline";
import { PetFormModal } from "@/components/PetFormModal";
import { QrCodeCard } from "@/components/QrCodeCard";
import { TopNav } from "@/components/TopNav";
import {
  approveClinicGrantAsOwner,
  deletePet,
  getCurrentProfile,
  getOwnerDashboardData,
  revokeClinicGrant,
  savePet,
} from "@/lib/data-service";
import {
  calculateAgeLabel,
  formatAuditActionLabel,
  formatSexLabel,
  formatSpeciesLabel,
  isVetRole,
  type AuditLogEntry,
  type ClinicAccessGrant,
  type MedicalRecord,
  type Pet,
  type PetInput,
  type Profile,
} from "@/lib/types";

type OwnerTab = "pets" | "access" | "audit";

export default function OwnerPortalPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<OwnerTab>("pets");
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [recordsByPetId, setRecordsByPetId] = useState<Record<string, MedicalRecord[]>>({});
  const [grants, setGrants] = useState<ClinicAccessGrant[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [petModalOpen, setPetModalOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const current = await getCurrentProfile();
      setProfile(current);
      if (!current) {
        setLoading(false);
        return;
      }
      if (isVetRole(current.role)) {
        router.replace("/vet");
        return;
      }
      const data = await getOwnerDashboardData();
      setPets(data.pets);
      setRecordsByPetId(data.recordsByPetId);
      setGrants(data.grants);
      setAuditLogs(data.auditLogs);
      setSelectedPetId((prev) => {
        if (prev && data.pets.some((p) => p.id === prev)) return prev;
        return data.pets[0]?.id ?? null;
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load owner dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAll();
    const onSync = () => void loadAll();
    window.addEventListener("storage", onSync);
    window.addEventListener("pawchart-db-updated", onSync);
    return () => {
      window.removeEventListener("storage", onSync);
      window.removeEventListener("pawchart-db-updated", onSync);
    };
  }, [loadAll]);

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleSavePet = async (input: PetInput, existingId?: string) => {
    const saved = await savePet(input, existingId);
    await loadAll();
    setSelectedPetId(saved.id);
    notify(existingId ? `Updated ${saved.name}'s profile.` : `Registered ${saved.name} successfully!`);
  };

  const handleDeletePet = async (pet: Pet) => {
    if (!window.confirm(`Remove ${pet.name} and their medical records from your account?`)) {
      return;
    }
    await deletePet(pet.id);
    await loadAll();
    notify(`Removed ${pet.name}.`);
  };

  const handleApproveGrant = async (grant: ClinicAccessGrant) => {
    await approveClinicGrantAsOwner(grant.id);
    await loadAll();
    notify(`Approved access for ${grant.clinic_name}.`);
  };

  const handleRevokeGrant = async (grant: ClinicAccessGrant) => {
    await revokeClinicGrant(grant.id);
    await loadAll();
    notify(`Revoked access for ${grant.clinic_name}.`);
  };

  const selectedPet = pets.find((p) => p.id === selectedPetId) ?? pets[0] ?? null;
  const selectedRecords = selectedPet ? recordsByPetId[selectedPet.id] ?? [] : [];
  const pendingGrants = grants.filter((g) => g.status === "pending");
  const activeGrants = grants.filter((g) => g.status === "active");
  const recentEmergencyLogs = auditLogs.filter((l) => l.action === "emergency_override");

  if (loading) {
    return (
      <div className="min-h-dvh">
        <TopNav profile={profile} />
        <main className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          Loading your Pet Owner portal...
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
            <PawPrint className="mx-auto h-10 w-10 text-teal-700" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              Sign in as a Pet Owner
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Register your pets, view vet-verified medical records, and control which clinics can
              access your charts.
            </p>
            <Link
              href="/auth?role=owner"
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
            >
              Sign in or Create Account
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-16">
      <TopNav profile={profile} onProfileChanged={() => void loadAll()} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Live status feedback */}
        <div role="status" aria-live="polite" className="mb-4">
          {statusMessage ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          ) : null}
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        ) : null}

        {/* Urgent Pending OTP Approval Banner */}
        {pendingGrants.length > 0 ? (
          <section
            aria-label="Pending clinic access requests"
            className="mb-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 shadow-xs"
          >
            <div className="flex items-center gap-2 text-amber-950">
              <ShieldAlert className="h-5 w-5 text-amber-700" aria-hidden="true" />
              <h2 className="text-base font-extrabold">
                Clinic Access Request Pending Approval ({pendingGrants.length})
              </h2>
            </div>
            <div className="mt-3 space-y-3">
              {pendingGrants.map((grant) => (
                <div
                  key={grant.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-white p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{grant.clinic_name}</p>
                    <p className="text-xs text-slate-600">
                      Requested by {grant.requested_by_name ?? "Clinic Staff"} • Read out this
                      6-digit code at check-in or approve directly below:
                    </p>
                    {grant.otp_plain_preview ? (
                      <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-white">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                          OTP Code
                        </span>
                        <span className="font-mono text-lg font-extrabold tracking-[0.25em]">
                          {grant.otp_plain_preview}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleApproveGrant(grant)}
                      className="min-h-11 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-800"
                    >
                      Approve Access
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRevokeGrant(grant)}
                      className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Deny
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Emergency Override Notice */}
        {recentEmergencyLogs.length > 0 ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-950">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
              <div>
                <span className="font-bold">Emergency Override Logged:</span>{" "}
                <strong>{recentEmergencyLogs[0].clinic_name}</strong> ({recentEmergencyLogs[0].actor_name})
                activated 24-hour emergency access. Reason:{" "}
                <em>&ldquo;{String(recentEmergencyLogs[0].metadata?.reason ?? "")}&rdquo;</em>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className="text-xs font-bold text-rose-800 underline"
            >
              Inspect Audit Log
            </button>
          </div>
        ) : null}

        {/* Header Hero Card */}
        <section className="paw-hero-gradient rounded-3xl p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#bfe37f]">
                Pawrent • Pet Owner Portal
              </span>
              <h1 className="mt-2 font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {profile.full_name}&apos;s Pet Family
              </h1>
              <p className="mt-1.5 text-sm text-slate-200">
                Lookup Phone:{" "}
                <code className="rounded-md bg-white/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#bfe37f]">
                  {profile.phone}
                </code>{" "}
                • {pets.length} registered pet{pets.length === 1 ? "" : "s"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingPet(null);
                setPetModalOpen(true);
              }}
              className="paw-btn-lime inline-flex min-h-12 items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Register New Pet</span>
            </button>
          </div>
        </section>

        {/* Navigation Tabs */}
        <nav
          aria-label="Owner portal sections"
          className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3"
        >
          <button
            type="button"
            onClick={() => setActiveTab("pets")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition ${
              activeTab === "pets"
                ? "bg-[#003451] text-white shadow-xs"
                : "bg-white text-[#003451] ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            <HeartPulse className="h-4 w-4" aria-hidden="true" />
            <span>My Pets &amp; Records ({pets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("access")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition ${
              activeTab === "access"
                ? "bg-[#003451] text-white shadow-xs"
                : "bg-white text-[#003451] ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span>
              Pet Pass &amp; Clinic Access ({activeGrants.length} active
              {pendingGrants.length ? ` • ${pendingGrants.length} pending` : ""})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("audit")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition ${
              activeTab === "audit"
                ? "bg-[#003451] text-white shadow-xs"
                : "bg-white text-[#003451] ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>Privacy &amp; Audit Log ({auditLogs.length})</span>
          </button>
        </nav>

        {/* TAB 1: MY PETS & MEDICAL RECORDS */}
        {activeTab === "pets" ? (
          <div className="mt-6">
            {pets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <PawPrint className="mx-auto h-10 w-10 text-teal-700" aria-hidden="true" />
                <h2 className="mt-4 text-lg font-extrabold text-slate-900">
                  Register your first pet
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
                  Add your pet&apos;s breed, date of birth, allergies, microchip ID, and handling
                  notes so any verified clinic has an accurate baseline.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPet(null);
                    setPetModalOpen(true);
                  }}
                  className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Register Pet
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_1fr]">
                {/* Pet Switcher Sidebar */}
                <aside className="space-y-3" aria-label="Your registered pets">
                  {pets.map((pet) => {
                    const isSelected = selectedPet?.id === pet.id;
                    const recCount = (recordsByPetId[pet.id] ?? []).length;
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        onClick={() => setSelectedPetId(pet.id)}
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          isSelected
                            ? "border-teal-600 bg-white shadow-sm ring-2 ring-teal-600/15"
                            : "border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-extrabold text-slate-900">{pet.name}</h3>
                            <p className="text-xs font-medium text-slate-600">
                              {formatSpeciesLabel(pet.species)} • {pet.breed}
                            </p>
                          </div>
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            {calculateAgeLabel(pet.date_of_birth, pet.dob_estimated)}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                          {pet.weight_kg != null ? (
                            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-teal-800">
                              {pet.weight_kg} kg
                            </span>
                          ) : null}
                          {pet.allergies.length > 0 ? (
                            <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-800">
                              {pet.allergies.length} allerg{pet.allergies.length === 1 ? "y" : "ies"}
                            </span>
                          ) : null}
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                            {recCount} record{recCount === 1 ? "" : "s"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </aside>

                {/* Selected Pet Detail + Medical Timeline */}
                {selectedPet ? (
                  <div className="space-y-6">
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-2xl font-extrabold text-slate-900">
                              {selectedPet.name}
                            </h2>
                            <span className="rounded-full bg-teal-50 px-3 py-0.5 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
                              {formatSpeciesLabel(selectedPet.species)} • {selectedPet.breed}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-slate-600">
                            {formatSexLabel(selectedPet.sex)} •{" "}
                            {calculateAgeLabel(selectedPet.date_of_birth, selectedPet.dob_estimated)}
                            {selectedPet.weight_kg != null ? ` • ${selectedPet.weight_kg} kg` : ""}
                            {selectedPet.microchip_id
                              ? ` • Microchip: ${selectedPet.microchip_id}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPet(selectedPet);
                              setPetModalOpen(true);
                            }}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeletePet(selectedPet)}
                            aria-label={`Delete ${selectedPet.name}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Clinical Alerts & Profile Grid */}
                      <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_14.5rem]">
                        <div className="space-y-3">
                          {selectedPet.allergies.length > 0 ? (
                            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
                                Allergies (Flagged for Vets)
                              </span>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {selectedPet.allergies.map((a) => (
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

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
                              <span className="font-bold uppercase tracking-wider text-slate-500">
                                Known Issues
                              </span>
                              <p className="mt-1 text-slate-800">
                                {selectedPet.known_issues.length > 0
                                  ? selectedPet.known_issues.join(" • ")
                                  : "None reported"}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
                              <span className="font-bold uppercase tracking-wider text-slate-500">
                                Ongoing Medications
                              </span>
                              {selectedPet.current_medications.length > 0 ? (
                                <ul className="mt-1 space-y-1 text-slate-800">
                                  {selectedPet.current_medications.map((m, i) => (
                                    <li key={i}>
                                      <strong>{m.name}</strong> {m.dosage} ({m.frequency})
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="mt-1 text-slate-800">None</p>
                              )}
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
                              <span className="font-bold uppercase tracking-wider text-slate-500">
                                Handling &amp; Behavior
                              </span>
                              <p className="mt-1 text-slate-800">
                                {selectedPet.behavioral_notes || "No special handling notes"}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
                              <span className="font-bold uppercase tracking-wider text-slate-500">
                                Diet &amp; Insurance
                              </span>
                              <p className="mt-1 text-slate-800">
                                {selectedPet.diet_notes || "No diet notes"}
                              </p>
                              {selectedPet.insurance_provider ? (
                                <p className="mt-1.5 font-semibold text-teal-800">
                                  Insurance: {selectedPet.insurance_provider}{" "}
                                  {selectedPet.insurance_policy_no
                                    ? `(${selectedPet.insurance_policy_no})`
                                    : ""}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <QrCodeCard
                          petName={selectedPet.name}
                          token={selectedPet.pet_pass_token}
                          compact
                        />
                      </div>
                    </section>

                    <section aria-labelledby="timeline-heading">
                      <div className="mb-3 flex items-center justify-between">
                        <h3
                          id="timeline-heading"
                          className="flex items-center gap-2 text-lg font-extrabold text-slate-900"
                        >
                          <ClipboardList className="h-5 w-5 text-teal-700" aria-hidden="true" />
                          <span>Veterinary Medical Timeline ({selectedRecords.length})</span>
                        </h3>
                      </div>
                      <MedicalTimeline records={selectedRecords} viewerMode="owner" />
                    </section>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        {/* TAB 2: PET PASS & CLINIC ACCESS */}
        {activeTab === "access" ? (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
              <h2 className="text-lg font-extrabold text-slate-900">
                Authorized Veterinary Clinics
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Only clinics listed as <strong>Active</strong> below can view your pets&apos;
                charts or add medical records. Revoking takes effect immediately.
              </p>

              {grants.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No clinics have requested access yet.
                </p>
              ) : (
                <ul className="mt-5 space-y-3">
                  {grants.map((g) => (
                    <li
                      key={g.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {g.clinic_name}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              g.status === "active"
                                ? "bg-emerald-100 text-emerald-900"
                                : g.status === "pending"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {g.status}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            via {g.grant_method.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {g.clinic_license ? `License ${g.clinic_license} • ` : ""}
                          {g.granted_at
                            ? `Granted ${new Date(g.granted_at).toLocaleString()}`
                            : `Requested ${new Date(g.created_at).toLocaleString()}`}
                          {g.expires_at
                            ? ` • Expires ${new Date(g.expires_at).toLocaleString()}`
                            : ""}
                        </p>
                        {g.emergency_reason ? (
                          <p className="mt-1 text-xs font-semibold text-rose-700">
                            Emergency Reason: {g.emergency_reason}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        {g.status === "pending" ? (
                          <button
                            type="button"
                            onClick={() => void handleApproveGrant(g)}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                          >
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            Approve
                          </button>
                        ) : null}
                        {g.status === "active" || g.status === "pending" ? (
                          <button
                            type="button"
                            onClick={() => void handleRevokeGrant(g)}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
                          >
                            <ShieldOff className="h-4 w-4" aria-hidden="true" />
                            Revoke Access
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <aside className="space-y-4">
              {pets.map((pet) => (
                <QrCodeCard key={pet.id} petName={pet.name} token={pet.pet_pass_token} />
              ))}
            </aside>
          </div>
        ) : null}

        {/* TAB 3: PRIVACY & AUDIT LOG */}
        {activeTab === "audit" ? (
          <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="text-lg font-extrabold text-slate-900">
              Immutable Privacy &amp; Access Audit Log
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Every phone lookup, consent request, emergency override, and medical record edit is
              permanently recorded here.
            </p>

            {auditLogs.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500">No audit activity yet.</p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-4">When</th>
                      <th className="py-3 pr-4">Event</th>
                      <th className="py-3 pr-4">Clinic &amp; Actor</th>
                      <th className="py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => {
                      const isEmergency = log.action === "emergency_override";
                      return (
                        <tr
                          key={log.id}
                          className={isEmergency ? "bg-rose-50/70" : "hover:bg-slate-50/70"}
                        >
                          <td className="whitespace-nowrap py-3.5 pr-4 text-xs text-slate-600">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                isEmergency
                                  ? "bg-rose-700 text-white"
                                  : log.action === "access_revoked"
                                    ? "bg-slate-200 text-slate-800"
                                    : "bg-teal-50 text-teal-900"
                              }`}
                            >
                              {formatAuditActionLabel(log.action)}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 text-xs">
                            <div className="font-bold text-slate-900">{log.clinic_name}</div>
                            <div className="text-slate-600">{log.actor_name}</div>
                          </td>
                          <td className="py-3.5 text-xs text-slate-700">
                            {log.pet_name ? (
                              <span className="mr-1.5 font-semibold text-slate-900">
                                [{log.pet_name}]
                              </span>
                            ) : null}
                            {log.metadata?.title ? String(log.metadata.title) : null}
                            {log.metadata?.reason ? (
                              <span className="font-semibold text-rose-800">
                                Reason: {String(log.metadata.reason)}
                              </span>
                            ) : null}
                            {log.metadata?.method ? (
                              <span>Method: {String(log.metadata.method)}</span>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}
      </main>

      <PetFormModal
        open={petModalOpen}
        onClose={() => setPetModalOpen(false)}
        existingPet={editingPet}
        onSave={handleSavePet}
      />
    </div>
  );
}
