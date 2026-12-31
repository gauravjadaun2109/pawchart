"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { PhoneInput } from "@/components/PhoneInput";
import { TopNav } from "@/components/TopNav";
import {
  DEMO_QUICK_ACCOUNTS,
  getAppMode,
  listVerifiedClinics,
  registerAccount,
  signInDemoQuickAccount,
  signInWithEmail,
} from "@/lib/data-service";
import { isVetRole, type Clinic, type UserRole } from "@/lib/types";

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get("role");
  const initialTabParam = searchParams.get("tab");

  const [tab, setTab] = useState<"signin" | "register">(
    initialTabParam === "register" ? "register" : "signin"
  );
  const [role, setRole] = useState<UserRole>(
    initialRoleParam === "vet" ? "vet" : "owner"
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [clinicId, setClinicId] = useState("");
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mode = getAppMode();

  useEffect(() => {
    void listVerifiedClinics().then((list) => {
      setClinics(list);
      if (list.length > 0 && !clinicId) {
        setClinicId(list[0].id);
      }
    });
  }, [clinicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const profile =
        tab === "signin"
          ? await signInWithEmail(email, password)
          : await registerAccount({
              role,
              full_name: fullName,
              phone,
              email,
              password,
              clinic_id: isVetRole(role) ? clinicId : null,
            });
      router.push(isVetRole(profile.role) ? "/vet" : "/owner");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoQuick = async (userId: string) => {
    setLoading(true);
    setError(null);
    try {
      const profile = await signInDemoQuickAccount(userId);
      router.push(isVetRole(profile.role) ? "/vet" : "/owner");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-[0.42fr_0.58fr]">
          {/* Left Navy-Forest Trust Panel (consistent with #portal split card) */}
          <aside className="paw-hero-gradient flex flex-col justify-between p-7 text-white sm:p-9">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#bfe37f]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                PawChart Access
              </span>
              <h1 className="mt-4 font-serif text-3xl font-bold leading-snug text-white">
                {tab === "signin" ? (
                  <>
                    Welcome back to <span className="text-[#bfe37f]">PawChart</span>
                  </>
                ) : (
                  <>
                    Create your <span className="text-[#bfe37f]">Health Portal</span>
                  </>
                )}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                {tab === "signin"
                  ? "Access your Pet Owner dashboard or Verified Veterinary Clinic workspace securely."
                  : "Register as a Pet Owner (User1) to manage your pets, or as Verified Clinic Staff (User2) to look up charts and publish medical updates."}
              </p>

              <ul className="mt-6 space-y-3 text-xs text-slate-100">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#bfe37f]"
                    aria-hidden="true"
                  />
                  <span>Consent-first phone lookup protected by 6-digit OTP &amp; QR Pet Pass</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#bfe37f]"
                    aria-hidden="true"
                  />
                  <span>Database Row-Level Security isolating clinic-only private notes</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#bfe37f]"
                    aria-hidden="true"
                  />
                  <span>Immutable audit log for every clinic lookup and chart update</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 border-t border-white/15 pt-4 text-xs text-slate-300">
              Need to test both roles? Register one <strong>Pet Owner</strong> and one{" "}
              <strong>Vet / Staff</strong> account to try the full consent flow.
            </div>
          </aside>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-8">
            <div className="flex rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setTab("signin");
                  setError(null);
                }}
                className={`min-h-11 flex-1 rounded-xl text-sm font-bold transition ${
                  tab === "signin"
                    ? "bg-[#003451] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#003451]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setError(null);
                }}
                className={`min-h-11 flex-1 rounded-xl text-sm font-bold transition ${
                  tab === "register"
                    ? "bg-[#003451] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#003451]"
                }`}
              >
                Create Account
              </button>
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {tab === "register" ? (
                <>
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-semibold text-[#003451]">
                      Account Type
                    </legend>
                    <div className="grid grid-cols-2 gap-3">
                      <label
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-bold transition ${
                          role === "owner"
                            ? "border-[#003451] bg-[#003451] text-white shadow-xs"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#003451]/40"
                        }`}
                      >
                        <input
                          type="radio"
                          name="role_group"
                          checked={role === "owner"}
                          onChange={() => setRole("owner")}
                          className="sr-only"
                        />
                        <UserRound className="h-4 w-4" aria-hidden="true" />
                        <span>Pet Owner</span>
                      </label>
                      <label
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-bold transition ${
                          isVetRole(role)
                            ? "border-[#003451] bg-[#003451] text-white shadow-xs"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#003451]/40"
                        }`}
                      >
                        <input
                          type="radio"
                          name="role_group"
                          checked={isVetRole(role)}
                          onChange={() => setRole("vet")}
                          className="sr-only"
                        />
                        <Stethoscope className="h-4 w-4" aria-hidden="true" />
                        <span>Vet / Staff</span>
                      </label>
                    </div>
                  </fieldset>

                  {isVetRole(role) ? (
                    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#c9e58f] bg-[#f5fae9] p-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="vet-subrole"
                          className="mb-1 block text-xs font-bold text-[#003451]"
                        >
                          Clinic Staff Role
                        </label>
                        <select
                          id="vet-subrole"
                          value={role}
                          onChange={(e) => setRole(e.target.value as UserRole)}
                          className="paw-select"
                        >
                          <option value="vet">Veterinarian (DVM)</option>
                          <option value="vet_admin">Clinic Admin</option>
                          <option value="vet_staff">Vet Tech / Receptionist</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="vet-clinic"
                          className="mb-1 block text-xs font-bold text-[#003451]"
                        >
                          Verified Clinic
                        </label>
                        <select
                          id="vet-clinic"
                          value={clinicId}
                          onChange={(e) => setClinicId(e.target.value)}
                          className="paw-select"
                          required
                        >
                          {clinics.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : null}

                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1 block text-sm font-semibold text-slate-800"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      name="full_name"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={isVetRole(role) ? "Dr. Priya Sharma, DVM" : "Alex Rivera"}
                      className="paw-input"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="mb-1 block text-sm font-semibold text-slate-800"
                    >
                      Phone Number
                    </label>
                    <p id="phone-hint" className="mb-1 text-xs text-slate-500">
                      {role === "owner"
                        ? "Verified clinics use this phone number to locate your pets during visits."
                        : "Direct clinic or staff phone number."}
                    </p>
                    <PhoneInput
                      id="auth-phone"
                      name="phone"
                      ariaDescribedBy="phone-hint"
                      required
                      value={phone}
                      onChange={setPhone}
                      placeholder="98765 43210"
                    />
                  </div>
                </>
              ) : null}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-sm font-semibold text-slate-800"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="paw-input"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#218dcc] hover:underline"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Hide password
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Show password
                      </>
                    )}
                  </button>
                </div>
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={tab === "signin" ? "current-password" : "new-password"}
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="paw-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="paw-btn-lime min-h-12 w-full rounded-full px-5 py-3 text-sm font-bold disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : tab === "signin"
                    ? "Sign In to Portal"
                    : "Create PawChart Account"}
              </button>
            </form>

            {mode === "demo" ? (
              <div className="mt-7 border-t border-slate-200 pt-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-[#003451]" aria-hidden="true" />
                  <span>Instant Demo Sign-In</span>
                </div>
                <div className="mt-3 space-y-2">
                  {DEMO_QUICK_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.id}
                      type="button"
                      onClick={() => void handleDemoQuick(acct.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:border-[#003451] hover:bg-[#f5fae9]"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#003451]">{acct.label}</div>
                        <div className="text-xs text-slate-600">{acct.detail}</div>
                      </div>
                      <span className="text-xs font-bold text-[#218dcc]">Enter →</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <div className="min-h-dvh">
      <TopNav profile={null} />
      <Suspense
        fallback={
          <div className="p-10 text-center text-sm text-slate-500">Loading portal...</div>
        }
      >
        <AuthFormContent />
      </Suspense>
    </div>
  );
}
