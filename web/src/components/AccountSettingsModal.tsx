"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { ModalDialog } from "./ModalDialog";
import { PhoneInput } from "./PhoneInput";
import { updateCurrentProfile } from "@/lib/data-service";
import {
  applyThemePreference,
  getSystemTheme,
  readThemePreference,
  type ThemePreference,
} from "@/lib/theme";
import type { Profile } from "@/lib/types";

interface AccountSettingsModalProps {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  onUpdated: (next: Profile) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Center-crops and compresses an uploaded image into a crisp 256x256 JPEG Data URL (~12-25 KB)
 * so profile pictures persist cleanly without external storage setup.
 */
async function resizeImageToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported in this browser."));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AccountSettingsModal({
  open,
  onClose,
  profile,
  onUpdated,
}: AccountSettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? "");
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light");

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFullName(profile.full_name);
    setPhone(profile.phone);
    setAddress(profile.address ?? "");
    setAvatarUrl(profile.avatar_url ?? "");
    setTheme(readThemePreference());
    setSystemTheme(getSystemTheme());
    setError(null);
  }, [open, profile]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, or WebP).");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await resizeImageToAvatarDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process profile photo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleThemeSelect = (next: ThemePreference) => {
    setTheme(next);
    applyThemePreference(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await updateCurrentProfile({
        full_name: fullName,
        phone,
        avatar_url: avatarUrl,
        address,
      });
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save account settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Account Settings"
      subtitle="Update your profile picture, contact details, and display theme."
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        ) : null}

        {/* Profile Picture */}
        <fieldset className="rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            Profile Picture
          </legend>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-teal-600/30 bg-teal-700 text-white shadow-xs">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={`${fullName || "Account"} profile picture`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-xl font-extrabold">
                  {getInitials(fullName)}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  id="account-avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoChange(e)}
                  className="visually-hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{uploading ? "Processing..." : avatarUrl ? "Change Photo" : "Upload Photo"}</span>
                </button>

                {avatarUrl ? (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl("")}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-slate-500">
                JPG, PNG, or WebP. Automatically cropped to a square avatar.
              </p>
            </div>
          </div>
        </fieldset>

        {/* Personal Details */}
        <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            Personal Details
          </legend>

          <div>
            <label htmlFor="acct-name" className="mb-1 block text-sm font-semibold text-slate-800">
              Full Name <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <input
              id="acct-name"
              name="full_name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="paw-input"
            />
          </div>

          <div>
            <label htmlFor="acct-phone" className="mb-1 block text-sm font-semibold text-slate-800">
              Phone Number <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <p id="acct-phone-hint" className="mb-1 text-xs text-slate-500">
              Verified clinics look up your pet records using this phone number.
            </p>
            <PhoneInput
              id="acct-phone"
              name="phone"
              ariaDescribedBy="acct-phone-hint"
              required
              value={phone}
              onChange={setPhone}
            />
          </div>

          <div>
            <label htmlFor="acct-email" className="mb-1 block text-sm font-semibold text-slate-800">
              Email Address
            </label>
            <input
              id="acct-email"
              type="email"
              value={profile.email}
              readOnly
              disabled
              className="paw-input cursor-not-allowed opacity-70"
            />
          </div>

          <div>
            <label htmlFor="acct-address" className="mb-1 block text-sm font-semibold text-slate-800">
              Home Address / City (Optional)
            </label>
            <textarea
              id="acct-address"
              name="address"
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, city, postal code — helpful for clinic intake forms"
              className="paw-textarea !min-h-[4.5rem]"
            />
          </div>
        </fieldset>

        {/* Appearance / Theme */}
        <fieldset className="space-y-2.5 rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            Appearance Theme
          </legend>
          <p className="text-xs text-slate-600">
            Choose Light, Dark, or match your device setting automatically.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                {
                  id: "system",
                  label: `System (${systemTheme})`,
                  icon: Monitor,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleThemeSelect(opt.id)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    active
                      ? "border-teal-600 bg-teal-700 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-12 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
