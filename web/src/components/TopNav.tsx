"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  Monitor,
  Moon,
  PawPrint,
  RotateCcw,
  Settings,
  ShieldCheck,
  Stethoscope,
  Sun,
} from "lucide-react";
import { AccountSettingsModal } from "./AccountSettingsModal";
import {
  DEMO_QUICK_ACCOUNTS,
  getAppMode,
  resetDemoDatabase,
  signInDemoQuickAccount,
  signOut,
} from "@/lib/data-service";
import {
  applyThemePreference,
  getSystemTheme,
  readThemePreference,
  type ThemePreference,
} from "@/lib/theme";
import { formatRoleLabel, isVetRole, type Profile } from "@/lib/types";

interface TopNavProps {
  profile: Profile | null;
  onProfileChanged?: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TopNav({ profile, onProfileChanged }: TopNavProps) {
  const router = useRouter();
  const mode = getAppMode();

  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light");
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTheme(readThemePreference());
    setSystemTheme(getSystemTheme());

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMqChange = () => setSystemTheme(mq.matches ? "dark" : "light");
    const onThemeSync = () => setTheme(readThemePreference());
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const next = readThemePreference();
        setTheme(next);
        applyThemePreference(next);
      }
    };

    mq.addEventListener("change", onMqChange);
    window.addEventListener("pawchart-theme-changed", onThemeSync);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onMqChange);
      window.removeEventListener("pawchart-theme-changed", onThemeSync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    onProfileChanged?.();
    router.push("/");
  };

  const handleQuickSwitch = async (userId: string) => {
    setMenuOpen(false);
    const next = await signInDemoQuickAccount(userId);
    onProfileChanged?.();
    router.push(isVetRole(next.role) ? "/vet" : "/owner");
  };

  const handleResetDemo = () => {
    resetDemoDatabase();
    onProfileChanged?.();
  };

  const handleThemeChange = (next: ThemePreference) => {
    setTheme(next);
    applyThemePreference(next);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 shadow-xs backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={profile ? (isVetRole(profile.role) ? "/vet" : "/owner") : "/"}
              className="flex items-center gap-2.5 text-[#003451]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#003451] text-[#bfe37f] shadow-xs">
                <PawPrint className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block font-serif text-lg font-bold leading-tight tracking-tight">
                  PawChart
                </span>
                <span className="block text-[11px] font-medium text-slate-500">
                  Pet &amp; Veterinary Health Portal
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
                {isVetRole(profile.role) && profile.clinic ? (
                  <div className="hidden text-right lg:block">
                    <div className="flex items-center justify-end gap-1 text-xs font-bold text-slate-900">
                      <Stethoscope className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                      <span>{profile.clinic.name}</span>
                    </div>
                    <div className="flex items-center justify-end gap-1 text-[11px] font-medium text-teal-800">
                      {profile.clinic.is_verified ? (
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                      <span>{formatRoleLabel(profile.role)}</span>
                    </div>
                  </div>
                ) : null}

                {/* Account Dropdown Trigger */}
                <div ref={menuContainerRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-sm font-bold text-slate-900 shadow-2xs transition hover:border-teal-500"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-700 text-xs font-extrabold text-white">
                      {profile.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.avatar_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(profile.full_name)
                      )}
                    </span>
                    <span className="hidden sm:inline">Account</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform ${
                        menuOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {menuOpen ? (
                    <div
                      role="menu"
                      aria-label="Account menu"
                      className="absolute right-0 mt-2 w-72 origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-black/5"
                    >
                      {/* Profile Summary */}
                      <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-700 text-sm font-extrabold text-white">
                          {profile.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={profile.avatar_url}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(profile.full_name)
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900">
                            {profile.full_name}
                          </p>
                          <p className="truncate text-xs text-slate-600">{profile.email}</p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-teal-800">
                            {profile.phone}
                          </p>
                        </div>
                      </div>

                      {/* Theme Switcher */}
                      <div className="mt-2 border-t border-slate-100 px-2 pt-2.5 pb-1.5">
                        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Theme
                        </p>
                        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
                          {(
                            [
                              { id: "light", label: "Light", icon: Sun },
                              { id: "dark", label: "Dark", icon: Moon },
                              { id: "system", label: "Auto", icon: Monitor },
                            ] as const
                          ).map((opt) => {
                            const Icon = opt.icon;
                            const active = theme === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                aria-pressed={active}
                                title={
                                  opt.id === "system"
                                    ? `System (${systemTheme})`
                                    : `${opt.label} theme`
                                }
                                onClick={() => handleThemeChange(opt.id)}
                                className={`inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition ${
                                  active
                                    ? "bg-teal-700 text-white shadow-2xs"
                                    : "text-slate-700 hover:bg-white/70"
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Settings & Sign Out Actions */}
                      <div className="mt-1 space-y-1 border-t border-slate-100 pt-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            setSettingsOpen(true);
                          }}
                          className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
                        >
                          <Settings className="h-4 w-4 text-teal-700" aria-hidden="true" />
                          <span>Account Settings &amp; Profile Pic</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleSignOut()}
                          className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" aria-hidden="true" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/#portal"
                  className="hidden min-h-10 items-center rounded-full px-4 py-2 text-sm font-semibold text-[#003451] transition hover:bg-slate-100 sm:inline-flex"
                >
                  How It Works
                </Link>
                <Link
                  href="/auth"
                  className="paw-btn-lime inline-flex min-h-10 items-center rounded-full px-5 py-2 text-sm font-bold"
                >
                  Sign in / Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {profile ? (
        <AccountSettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          profile={profile}
          onUpdated={() => onProfileChanged?.()}
        />
      ) : null}
    </>
  );
}
