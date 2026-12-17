"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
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

  const [tab, setTab] = useState<"signin" | "register">("signin");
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
    <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setError(null);
            }}
            className={`min-h-11 flex-1 rounded-xl text-sm font-bold transition ${
              tab === "signin"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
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
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
          {tab === "signin" ? "Welcome back to PawChart" : "Create your PawChart account"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {tab === "signin"
            ? "Sign in to access your Pet Owner dashboard or Verified Clinic workspace."
            : "Choose whether you are registering as a Pet Owner (User1) or Vet / Clinic Staff (User2)."}
        </p>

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
                <legend className="text-sm font-semibold text-slate-800">
                  Account Type
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3.5 text-sm font-bold transition ${
                      role === "owner"
                        ? "border-teal-600 bg-teal-50/70 text-teal-950"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role_group"
                      checked={role === "owner"}
                      onChange={() => setRole("owner")}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <UserRound className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>Pet Owner</span>
                  </label>
                  <label
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3.5 text-sm font-bold transition ${
                      isVetRole(role)
                        ? "border-teal-600 bg-teal-50/70 text-teal-950"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role_group"
                      checked={isVetRole(role)}
                      onChange={() => setRole("vet")}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <Stethoscope className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>Vet / Staff</span>
                  </label>
                </div>
              </fieldset>

              {isVetRole(role) ? (
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-teal-200 bg-teal-50/40 p-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="vet-subrole"
                      className="mb-1 block text-xs font-bold text-slate-800"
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
                      className="mb-1 block text-xs font-bold text-slate-800"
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
                <input
                  id="auth-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  aria-describedby="phone-hint"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (415) 555-0199"
                  className="paw-input"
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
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
            className="min-h-12 w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : tab === "signin"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        {mode === "demo" ? (
          <div className="mt-7 border-t border-slate-200 pt-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Instant Demo Sign-In</span>
            </div>
            <div className="mt-3 space-y-2">
              {DEMO_QUICK_ACCOUNTS.map((acct) => (
                <button
                  key={acct.id}
                  type="button"
                  onClick={() => void handleDemoQuick(acct.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:border-teal-500 hover:bg-teal-50/40"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{acct.label}</div>
                    <div className="text-xs text-slate-600">{acct.detail}</div>
                  </div>
                  <span className="text-xs font-bold text-teal-700">Enter →</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <div className="min-h-dvh">
      <TopNav profile={null} />
      <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading...</div>}>
        <AuthFormContent />
      </Suspense>
    </div>
  );
}
