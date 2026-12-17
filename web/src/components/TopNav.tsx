"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  PawPrint,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import {
  DEMO_QUICK_ACCOUNTS,
  getAppMode,
  resetDemoDatabase,
  signInDemoQuickAccount,
  signOut,
} from "@/lib/data-service";
import { formatRoleLabel, isVetRole, type Profile } from "@/lib/types";

interface TopNavProps {
  profile: Profile | null;
  onProfileChanged?: () => void;
}

export function TopNav({ profile, onProfileChanged }: TopNavProps) {
  const router = useRouter();
  const mode = getAppMode();

  const handleSignOut = async () => {
    await signOut();
    onProfileChanged?.();
    router.push("/");
  };

  const handleQuickSwitch = async (userId: string) => {
    const next = await signInDemoQuickAccount(userId);
    onProfileChanged?.();
    router.push(isVetRole(next.role) ? "/vet" : "/owner");
  };

  const handleResetDemo = () => {
    resetDemoDatabase();
    onProfileChanged?.();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href={profile ? (isVetRole(profile.role) ? "/vet" : "/owner") : "/"}
            className="flex items-center gap-2.5 text-slate-900"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
              <PawPrint className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-base font-extrabold leading-tight tracking-tight">
                PawChart
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Pet &amp; Veterinary Health Network
              </span>
            </div>
          </Link>

          <span
            className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${
              mode === "supabase"
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                mode === "supabase" ? "bg-emerald-600" : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
            {mode === "supabase" ? "Live Supabase" : "Interactive Demo Mode"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {mode === "demo" ? (
            <div className="flex items-center gap-1.5">
              <label htmlFor="demo-role-switcher" className="sr-only">
                Switch demo account
              </label>
              <select
                id="demo-role-switcher"
                value={profile?.id ?? ""}
                onChange={(e) => {
                  if (e.target.value) void handleQuickSwitch(e.target.value);
                }}
                className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-400"
              >
                <option value="">Switch Demo Role...</option>
                {DEMO_QUICK_ACCOUNTS.map((acct) => (
                  <option key={acct.id} value={acct.id}>
                    {acct.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleResetDemo}
                title="Reset sample data"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {profile ? (
            <div className="flex items-center gap-2.5">
              <div className="hidden text-right md:block">
                <div className="flex items-center justify-end gap-1.5 text-sm font-bold text-slate-900">
                  {isVetRole(profile.role) ? (
                    <Stethoscope className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  ) : (
                    <UserRound className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  )}
                  <span>{profile.full_name}</span>
                </div>
                <div className="flex items-center justify-end gap-1 text-xs text-slate-500">
                  <span>{formatRoleLabel(profile.role)}</span>
                  {profile.clinic ? (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-0.5 text-teal-800 font-medium">
                        {profile.clinic.is_verified ? (
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                        {profile.clinic.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>•</span>
                      <span>{profile.phone}</span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="inline-flex min-h-10 items-center rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Sign in / Register
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
