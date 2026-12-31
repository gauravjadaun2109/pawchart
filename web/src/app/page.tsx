"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  Cat,
  CheckCircle2,
  ClipboardList,
  Dog,
  FileCheck2,
  HeartPulse,
  Lock,
  Minus,
  PawPrint,
  Phone,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Syringe,
  UserRound,
} from "lucide-react";
import { TopNav } from "@/components/TopNav";
import {
  DEMO_QUICK_ACCOUNTS,
  getAppMode,
  getCurrentProfile,
  signInDemoQuickAccount,
} from "@/lib/data-service";
import { isVetRole, type Profile } from "@/lib/types";

const FAQS = [
  {
    q: "Can any vet look up my pet's medical records just by typing my phone number?",
    a: "No. Only verified veterinary clinics can run a phone lookup, and if the clinic does not already have an active consent grant from you, they see only a minimal preview (first name, last initial, and pet count). Your pets' medical history stays locked until you approve a 6-digit OTP, flash your QR Pet Pass, or an ER vet logs a 24-hour Emergency Override.",
  },
  {
    q: "How does the Emergency Break-Glass Override work?",
    a: "In urgent triage where a pet parent cannot respond, a verified vet can activate temporary 24-hour emergency access by entering a mandatory clinical justification. The override immediately creates a highlighted, permanent entry in your Privacy & Audit Log showing the clinic, vet name, timestamp, and exact reason.",
  },
  {
    q: "Can pet owners see internal clinic notes written by vets?",
    a: "No. When a vet publishes a visit record, they fill out a Pet-Parent Discharge Summary (shared cleanly with User1 along with prescriptions, vitals, and vaccine dates) and an optional Clinic-Only Private Note stored in a separate Row-Level Security table accessible exclusively to that clinic.",
  },
  {
    q: "Can I manage multiple pets under one Pet Owner account?",
    a: "Yes. Register as many dogs, cats, birds, rabbits, or other pets as you have under one account. Each pet gets its own clinical baseline, allergies alert list, medical timeline, and scannable QR Pet Pass.",
  },
  {
    q: "Can I revoke a clinic's access later?",
    a: "Yes. Open the Pet Pass & Clinic Access tab in your Pet Owner portal and tap Revoke Access next to any clinic. Access is cut off immediately at the database Row-Level Security layer and logged in your audit trail.",
  },
];

const CAPABILITIES = [
  {
    icon: Phone,
    tag: "Consent-Gated",
    title: "Phone Lookup + OTP / QR Pass",
    body: "Verified clinics locate owners in seconds by phone number or QR Pet Pass—never exposing medical charts without explicit consent.",
  },
  {
    icon: ShieldAlert,
    tag: "Critical Alerts",
    title: "Pinned Allergy & Handling Flags",
    body: "Drug allergies, dietary restrictions, and behavioral notes pin to the top of every vet chart so staff see them before examining your pet.",
  },
  {
    icon: ClipboardList,
    tag: "Structured SOAP",
    title: "Vitals, SOAP Notes & Prescriptions",
    body: "Vets record Subjective, Objective vitals (auto-syncing latest weight), Assessment, Plan, and clear take-home discharge summaries.",
  },
  {
    icon: Syringe,
    tag: "Immunization",
    title: "Digital Vaccination History",
    body: "Track Rabies, DHPP, FVRCP, and boosters with vaccine names, lot/batch numbers, and next due dates—always ready on your phone.",
  },
  {
    icon: Lock,
    tag: "Strict RLS",
    title: "Isolated Clinic-Only Notes",
    body: "PostgreSQL Row-Level Security keeps internal clinic notes strictly private to the authoring practice while sharing care summaries with owners.",
  },
  {
    icon: FileCheck2,
    tag: "Full Audit Trail",
    title: "Immutable Privacy Log",
    body: "Pet parents see every phone lookup, consent approval, emergency override, and medical record update with clinic and clinician attribution.",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [portalRole, setPortalRole] = useState<"owner" | "vet">("owner");
  const [petSpecies, setPetSpecies] = useState<"dog" | "cat" | "other">("dog");
  const [vetRole, setVetRole] = useState<"vet" | "vet_admin" | "vet_staff">("vet");
  const [openFaq, setOpenFaq] = useState<number>(0);
  const mode = getAppMode();

  useEffect(() => {
    void getCurrentProfile().then(setProfile).catch(() => setProfile(null));
  }, []);

  const handleQuickEnter = async (userId: string) => {
    const signedIn = await signInDemoQuickAccount(userId);
    setProfile(signedIn);
    router.push(isVetRole(signedIn.role) ? "/vet" : "/owner");
  };

  return (
    <div id="top" className="min-h-dvh">
      <TopNav
        profile={profile}
        onProfileChanged={() =>
          void getCurrentProfile().then(setProfile).catch(() => setProfile(null))
        }
      />

      {/* HERO SECTION */}
      <section className="paw-hero-gradient relative overflow-hidden text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#bfe37f]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#218dcc]/20 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#bfe37f] backdrop-blur-md">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>VERIFIED PET OWNER &amp; VETERINARY PORTAL</span>
            </div>

            <h1 className="mt-5 font-serif text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              One Portable Health Chart for Every Pet—
              <span className="text-[#bfe37f]">Owned by Parents, Updated by Vets.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200">
              Pet owners (<strong className="text-white">User1</strong>) register complete medical
              and behavioral profiles once. Verified clinics (
              <strong className="text-white">User2</strong>) look up records by phone number or QR
              Pet Pass, verify consent, and publish structured SOAP notes, vaccines, and discharge
              summaries.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm text-slate-100">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#bfe37f]" aria-hidden="true" />
                <span>Consent-first phone lookup with 6-digit OTP &amp; QR Pet Pass</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#bfe37f]" aria-hidden="true" />
                <span>Logged 24-hour Emergency Override for critical triage</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#bfe37f]" aria-hidden="true" />
                <span>PostgreSQL Row-Level Security &amp; immutable owner audit log</span>
              </li>
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {profile ? (
                <Link
                  href={isVetRole(profile.role) ? "/vet" : "/owner"}
                  className="paw-btn-lime inline-flex min-h-12 items-center gap-2 rounded-full px-7 py-3 text-sm font-bold"
                >
                  <span>Open My {isVetRole(profile.role) ? "Vet Clinic" : "Pet Owner"} Portal</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth?role=owner"
                    className="paw-btn-lime inline-flex min-h-12 items-center gap-2 rounded-full px-7 py-3 text-sm font-bold"
                  >
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                    <span>Pet Owner Portal (User1)</span>
                  </Link>
                  <Link
                    href="/auth?role=vet"
                    className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                  >
                    <Stethoscope className="h-4 w-4 text-[#bfe37f]" aria-hidden="true" />
                    <span>Vet &amp; Staff Portal (User2)</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right Frosted-Glass Quick Portal Card (inspired by hero quick-action card) */}
          <div className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#bfe37f]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Quick Portal Access
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Web &amp; Mobile Ready
              </span>
            </div>

            <h2 className="mt-2 font-serif text-2xl font-bold text-white">
              Choose Your Workspace
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              Dedicated interfaces tailored for pet parents and veterinary care teams.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3">
              <Link
                href={profile && !isVetRole(profile.role) ? "/owner" : "/auth?role=owner"}
                className="group flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 transition hover:border-[#bfe37f] hover:bg-white/15"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#bfe37f] text-[#003451]">
                    <HeartPulse className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">Pet Owner / Parent (User1)</p>
                    <p className="mt-0.5 text-xs text-slate-200">
                      Register pets, display QR Pet Pass, approve clinic OTPs &amp; review medical
                      history.
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-[#bfe37f] transition group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href={profile && isVetRole(profile.role) ? "/vet" : "/auth?role=vet"}
                className="group flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 transition hover:border-[#bfe37f] hover:bg-white/15"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#218dcc] text-white">
                    <Stethoscope className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">Vet &amp; Clinic Staff (User2)</p>
                    <p className="mt-0.5 text-xs text-slate-200">
                      Search by owner phone or QR Pass, view allergy alerts &amp; publish SOAP /
                      vaccine records.
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-[#bfe37f] transition group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {mode === "demo" ? (
              <div className="mt-5 border-t border-white/15 pt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#bfe37f]">
                  Instant Local Demo Accounts
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {DEMO_QUICK_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.id}
                      type="button"
                      onClick={() => void handleQuickEnter(acct.id)}
                      className="flex items-center justify-between rounded-xl border border-white/15 bg-[#00263b]/60 px-3.5 py-2.5 text-left text-xs font-semibold text-white transition hover:border-[#bfe37f]"
                    >
                      <span>{acct.label}</span>
                      <span className="text-[#bfe37f]">Enter →</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/10 bg-[#00263b]/60 px-4 py-3 text-xs text-slate-200">
                <span>Already have a PawChart account?</span>
                <Link href="/auth" className="font-bold text-[#bfe37f] hover:underline">
                  Sign in →
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* 3-STEP WORKFLOW SECTION */}
        <section className="py-16" aria-labelledby="steps-heading">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c9e58f] bg-[#f5fae9] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#003451]">
              <Sparkles className="h-3.5 w-3.5 text-[#7ab528]" aria-hidden="true" />
              How PawChart Works
            </span>
            <h2
              id="steps-heading"
              className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#003451] sm:text-4xl"
            >
              Simple steps for <span className="text-[#218dcc]">seamless pet care</span>
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Keep every vaccination, allergy, prescription, and clinic visit synchronized between
              pet parents and verified vets.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                num: "01",
                icon: PawPrint,
                title: "Register Your Pet Once",
                body: "Add breed, DOB, spay/neuter status, microchip, allergies, ongoing meds, diet, and handling notes under your phone number.",
                pill: "Generates instant QR Pet Pass",
              },
              {
                num: "02",
                icon: QrCode,
                title: "Consent-First Vet Lookup",
                body: "At any verified clinic, staff look up your phone number and unlock records via 6-digit OTP, QR Pet Pass, or logged ER Override.",
                pill: "Revoke access in one tap",
              },
              {
                num: "03",
                icon: ClipboardList,
                title: "Living Medical Timeline",
                body: "Vets publish structured SOAP notes, vitals, vaccines, and prescriptions—instantly synced to your Pet Owner portal.",
                pill: "Private clinic notes isolated",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5fae9] text-[#003451] ring-1 ring-[#c9e58f]">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <span className="font-serif text-4xl font-bold text-slate-200">
                        {step.num}
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-xl font-bold text-[#003451]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5fae9] px-3 py-1 text-xs font-semibold text-[#003451]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#7ab528]" aria-hidden="true" />
                      {step.pill}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SIGNATURE SPLIT PORTAL CARD (modeled after deepetservices.com/#book) */}
        <section id="portal" className="scroll-mt-24 py-8" aria-labelledby="portal-card-heading">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl">
            <div className="grid grid-cols-1 md:grid-cols-[0.42fr_0.58fr]">
              {/* Left 42% Dark Navy-Forest Trust Panel */}
              <div className="paw-hero-gradient flex flex-col justify-between p-7 text-white sm:p-9">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#bfe37f]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Unified Health Portal
                  </span>

                  <h2
                    id="portal-card-heading"
                    className="mt-4 font-serif text-3xl font-bold leading-snug text-white"
                  >
                    Start Your Pet&apos;s{" "}
                    <span className="block text-[#bfe37f]">Digital Health Chart</span>
                  </h2>

                  <ul className="mt-6 space-y-3.5 text-sm text-slate-100">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#bfe37f]"
                        aria-hidden="true"
                      />
                      <span>Verified Clinic Phone Number &amp; QR Pet Pass Lookup</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#bfe37f]"
                        aria-hidden="true"
                      />
                      <span>Allergies, Meds, Vitals &amp; Structured SOAP Records</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#bfe37f]"
                        aria-hidden="true"
                      />
                      <span>Owner Discharge Summaries Separate from Private Clinic Notes</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#bfe37f]"
                        aria-hidden="true"
                      />
                      <span>Complete Privacy Audit Trail &amp; Instant Access Revocation</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8 border-t border-white/15 pt-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#bfe37f]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Protected by PostgreSQL Row-Level Security</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Built for Web today and ready to share the same backend with iOS.
                  </p>
                </div>
              </div>

              {/* Right 58% Interactive Entry Panel */}
              <div className="p-7 sm:p-9">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-2xl font-bold text-[#003451]">
                      Launch Your Portal
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Select your account type to register or jump directly into your workspace.
                    </p>
                  </div>
                  <span className="rounded-full border border-[#c9e58f] bg-[#f5fae9] px-3 py-1 text-xs font-bold text-[#003451]">
                    User1 &amp; User2
                  </span>
                </div>

                {/* Role Segmented Toggle */}
                <div className="mt-6">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    I am signing in as
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPortalRole("owner")}
                      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                        portalRole === "owner"
                          ? "border-[#003451] bg-[#003451] text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#003451]/40"
                      }`}
                    >
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                      <span>Pet Owner (User1)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPortalRole("vet")}
                      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                        portalRole === "vet"
                          ? "border-[#003451] bg-[#003451] text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#003451]/40"
                      }`}
                    >
                      <Stethoscope className="h-4 w-4" aria-hidden="true" />
                      <span>Vet / Staff (User2)</span>
                    </button>
                  </div>
                </div>

                {/* Contextual Selector: Species Pills for User1 OR Staff Role Pills for User2 */}
                {portalRole === "owner" ? (
                  <div className="mt-5">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Registering a pet? Pick species
                    </p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: "dog", label: "Dog", icon: Dog },
                          { id: "cat", label: "Cat", icon: Cat },
                          { id: "other", label: "Other", icon: Sparkles },
                        ] as const
                      ).map((sp) => {
                        const Icon = sp.icon;
                        const active = petSpecies === sp.id;
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => setPetSpecies(sp.id)}
                            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                              active
                                ? "border-[#003451] bg-[#003451] text-white shadow-xs"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#003451]/40"
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            <span>{sp.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600">
                      <p className="font-bold text-[#003451]">Included in your Pet Owner Portal:</p>
                      <p className="mt-1 leading-relaxed">
                        Unlimited pet profiles, automatic age calculation, scannable QR Pet Pass,
                        one-tap clinic OTP approvals, full medical timeline, and Light/Dark theme
                        account settings.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Select clinic staff role
                    </p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: "vet", label: "Vet (DVM)" },
                          { id: "vet_admin", label: "Clinic Admin" },
                          { id: "vet_staff", label: "Vet Staff" },
                        ] as const
                      ).map((r) => {
                        const active = vetRole === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setVetRole(r.id)}
                            className={`inline-flex min-h-12 items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                              active
                                ? "border-[#003451] bg-[#003451] text-white shadow-xs"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#003451]/40"
                            }`}
                          >
                            {r.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600">
                      <p className="font-bold text-[#003451]">Included in your Vet Clinic Portal:</p>
                      <p className="mt-1 leading-relaxed">
                        International phone number lookup, QR Pet Pass check-in, pinned allergy
                        &amp; handling banners, SOAP &amp; vaccination editor, and isolated
                        clinic-only notes.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-6 space-y-2.5">
                  <Link
                    href={
                      portalRole === "owner"
                        ? `/auth?role=owner&tab=register`
                        : `/auth?role=vet&tab=register`
                    }
                    className="paw-btn-lime flex min-h-13 w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
                  >
                    <span>
                      {portalRole === "owner"
                        ? "Continue to Pet Owner Registration"
                        : "Continue to Verified Clinic Portal"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <p className="text-center text-xs text-slate-500">
                    Already registered?{" "}
                    <Link
                      href={`/auth?role=${portalRole}`}
                      className="font-bold text-[#218dcc] hover:underline"
                    >
                      Sign in to your account
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CAPABILITIES BENTO GRID (inspired by "Why Choose" section) */}
        <section className="py-16" aria-labelledby="why-heading">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c9e58f] bg-[#f5fae9] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#003451]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#7ab528]" aria-hidden="true" />
              Platform Capabilities
            </span>
            <h2
              id="why-heading"
              className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#003451] sm:text-4xl"
            >
              Why Choose <span className="text-[#218dcc]">PawChart?</span>
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Purpose-built around clinical safety, owner privacy, and fast clinic check-in.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:border-[#a3d858] hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5fae9] text-[#003451] ring-1 ring-[#c9e58f]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[#f5fae9] px-3 py-1 text-[11px] font-bold text-[#003451]">
                      {cap.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-lg font-bold text-[#003451]">{cap.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{cap.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ ACCORDION (modeled cleanly on screenshot) */}
        <section className="mx-auto max-w-4xl py-12 pb-20" aria-labelledby="faq-heading">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#003451] shadow-2xs">
              Frequently Asked Questions
            </span>
            <h2
              id="faq-heading"
              className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#003451] sm:text-4xl"
            >
              Got Questions? We&apos;ve Got Answers
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Everything you need to know about privacy, consent, and veterinary record access.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border bg-white transition ${
                    isOpen
                      ? "border-[#95c93d] shadow-sm"
                      : "border-slate-200/80 hover:border-slate-300"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="text-sm font-bold text-[#003451] sm:text-base">{item.q}</span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                        isOpen
                          ? "bg-[#003451] text-white"
                          : "bg-slate-100 text-[#003451]"
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  {isOpen ? (
                    <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* DARK NAVY FOOTER */}
      <footer className="bg-[#00263b] text-slate-200">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#003451] text-[#bfe37f] ring-1 ring-white/15">
                <PawPrint className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-serif text-xl font-bold text-white">PawChart</span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-300">
              Portable pet health records built for pet parents and verified veterinary clinics—with
              consent-gated phone lookup and transparent audit trails.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#bfe37f]">Portals</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/owner" className="text-slate-200 transition hover:text-[#bfe37f]">
                  Pet Owner Portal (User1)
                </Link>
              </li>
              <li>
                <Link href="/vet" className="text-slate-200 transition hover:text-[#bfe37f]">
                  Vet &amp; Staff Portal (User2)
                </Link>
              </li>
              <li>
                <Link href="/auth" className="text-slate-200 transition hover:text-[#bfe37f]">
                  Sign In / Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#bfe37f]">
              Security &amp; Privacy
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li>Verified Clinic Phone Lookup &amp; 6-Digit OTP</li>
              <li>Scannable QR Pet Pass &amp; Instant Revocation</li>
              <li>PostgreSQL Row-Level Security (RLS)</li>
              <li>Isolated Clinic-Only Private Notes</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-slate-400 sm:px-6">
            <span>© {new Date().getFullYear()} PawChart. All rights reserved.</span>
            <a
              href="#top"
              aria-label="Back to top"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#003451] text-white ring-1 ring-white/15 transition hover:bg-[#0b4666]"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
