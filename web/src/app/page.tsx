"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  HeartPulse,
  Phone,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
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

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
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
    <div className="min-h-dvh">
      <TopNav
        profile={profile}
        onProfileChanged={() =>
          void getCurrentProfile().then(setProfile).catch(() => setProfile(null))
        }
      />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
        {/* Hero */}
        <section className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-900">
            <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>Portable Veterinary Records • Consent-First Phone Lookup</span>
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            One living medical chart for every pet—owned by parents, updated by vets.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Pet owners register complete health &amp; behavioral profiles once. Verified veterinary
            clinics look up records by phone number or QR Pet Pass, secure instant consent, and
            publish structured SOAP notes, vaccinations, and discharge summaries.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {profile ? (
              <Link
                href={isVetRole(profile.role) ? "/vet" : "/owner"}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800"
              >
                <span>Open My {isVetRole(profile.role) ? "Vet Clinic" : "Pet Owner"} Portal</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth?role=owner"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800"
                >
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  <span>Pet Owner Portal (User1)</span>
                </Link>
                <Link
                  href="/auth?role=vet"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 shadow-2xs transition hover:border-teal-500 hover:text-teal-900"
                >
                  <Stethoscope className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <span>Vet &amp; Staff Portal (User2)</span>
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Interactive Demo Launcher */}
        {mode === "demo" ? (
          <section
            aria-labelledby="demo-heading"
            className="mx-auto mt-12 max-w-5xl rounded-3xl border border-teal-200 bg-gradient-to-br from-white via-teal-50/35 to-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  Zero-Config Interactive Demo
                </span>
                <h2 id="demo-heading" className="mt-1 text-xl font-extrabold text-slate-900">
                  Try the complete User1 ↔ User2 workflow right now
                </h2>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                Ready for Supabase when env vars are set
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {DEMO_QUICK_ACCOUNTS.map((acct) => {
                const vet = isVetRole(acct.role);
                return (
                  <button
                    key={acct.id}
                    type="button"
                    onClick={() => void handleQuickEnter(acct.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md"
                  >
                    <div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                          vet
                            ? "bg-slate-900 text-white"
                            : "bg-teal-100 text-teal-900"
                        }`}
                      >
                        {vet ? (
                          <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {vet ? "User2 • Vet Clinic" : "User1 • Pet Owner"}
                      </span>
                      <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-teal-800">
                        {acct.label.split(" (")[0]}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {acct.detail}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                      Enter portal
                      <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-slate-600">
              <strong>Recommended test path:</strong> Enter as <strong>Dr. Marcus Chen (Harbor ER)</strong>,
              search Maya&apos;s phone <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">+1 (415) 555-0134</code>,
              test OTP / QR (<code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">PAW-MILO-74</code>) or Emergency Override,
              publish a SOAP note, then switch to <strong>Maya Patel</strong> to see the record &amp; audit log live.
            </p>
          </section>
        ) : null}

        {/* Dual-Interface Highlights */}
        <section className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-2xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">
              Built for Pet Parents (User1)
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <span>
                  Register complete pet profiles: DOB, spay/neuter status, microchip, allergies,
                  known conditions, medications, diet, and handling preferences.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <span>
                  Flash your <strong>QR Pet Pass</strong> or approve a 6-digit OTP on first clinic
                  visit—and revoke any clinic&apos;s access with one tap.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <span>
                  Full <strong>Privacy &amp; Audit Log</strong> showing every phone lookup,
                  emergency override, and medical record update.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-2xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <Stethoscope className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">
              Built for Verified Vets &amp; Staff (User2)
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <span>
                  Instant lookup by owner phone number or QR Pet Pass token, gated by owner
                  consent or logged 24-hour <strong>Emergency Override</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <span>
                  Pinned <strong>Critical Alerts Banner</strong> surfaces drug/food allergies,
                  handling flags, and active medications immediately.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <span>
                  Publish structured SOAP notes, vitals, vaccinations, and prescriptions—with
                  separate <strong>Owner Discharge Summaries</strong> and{" "}
                  <strong>Clinic-Only Private Notes</strong>.
                </span>
              </li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
