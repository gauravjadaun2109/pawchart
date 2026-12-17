"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, QrCode } from "lucide-react";

interface QrCodeCardProps {
  petName: string;
  token: string;
  compact?: boolean;
}

export function QrCodeCard({ petName, token, compact = false }: QrCodeCardProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(`PAWCHART:${token}`, {
      width: compact ? 156 : 196,
      margin: 2,
      color: {
        dark: "#0f1f1d",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [token, compact]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="flex flex-col items-center rounded-2xl border border-teal-200/80 bg-gradient-to-b from-teal-50/70 to-white p-4 text-center">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-800">
        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Pet Pass • {petName}</span>
      </div>
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={dataUrl}
          alt={`Scannable QR Pet Pass for ${petName} with code ${token}`}
          width={compact ? 156 : 196}
          height={compact ? 156 : 196}
          className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
        />
      ) : (
        <div className="flex h-40 w-40 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs text-slate-400">
          Generating QR...
        </div>
      )}
      <div className="mt-3 flex items-center gap-2">
        <code className="rounded-lg bg-slate-900 px-3 py-1.5 font-mono text-sm font-bold tracking-wider text-white">
          {token}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <p className="mt-2 max-w-[240px] text-xs text-slate-600">
        Show this QR or code at any verified clinic front desk for instant check-in.
      </p>
    </div>
  );
}
