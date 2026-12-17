"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ALL_COUNTRIES,
  combinePhoneValue,
  DEFAULT_DIAL_CODE,
  POPULAR_COUNTRIES,
  splitPhoneValue,
} from "@/lib/countries";

interface PhoneInputProps {
  id: string;
  name?: string;
  value: string;
  onChange: (fullPhone: string) => void;
  required?: boolean;
  placeholder?: string;
  ariaDescribedBy?: string;
  defaultIso?: string;
}

const POPULAR_ISO_SET = new Set(POPULAR_COUNTRIES.map((c) => c.iso));
const OTHER_COUNTRIES = ALL_COUNTRIES.filter((c) => !POPULAR_ISO_SET.has(c.iso));
const COUNTRY_BY_ISO = new Map(ALL_COUNTRIES.map((c) => [c.iso, c]));

function isoForDial(dial: string, fallbackIso: string): string {
  const popular = POPULAR_COUNTRIES.find((c) => c.dial === dial);
  if (popular) return popular.iso;
  const anyCountry = ALL_COUNTRIES.find((c) => c.dial === dial);
  return anyCountry?.iso ?? fallbackIso;
}

export function PhoneInput({
  id,
  name = "phone",
  value,
  onChange,
  required = false,
  placeholder = "98765 43210",
  ariaDescribedBy,
  defaultIso = "IN",
}: PhoneInputProps) {
  const defaultDial = COUNTRY_BY_ISO.get(defaultIso)?.dial ?? DEFAULT_DIAL_CODE;
  const initial = useMemo(() => {
    const parsed = splitPhoneValue(value, defaultDial);
    return {
      iso: value.trim() ? isoForDial(parsed.dial, defaultIso) : defaultIso,
      local: parsed.local,
    };
  }, [value, defaultDial, defaultIso]);

  const [selectedIso, setSelectedIso] = useState(initial.iso);
  const [local, setLocal] = useState(initial.local);

  const selectedDial = COUNTRY_BY_ISO.get(selectedIso)?.dial ?? defaultDial;

  // Sync when parent programmatically changes `value` (e.g., edit modal open or demo chip click)
  useEffect(() => {
    const parsed = splitPhoneValue(value, selectedDial);
    const currentCombined = combinePhoneValue(selectedDial, local);
    const incomingCombined = combinePhoneValue(parsed.dial, parsed.local);
    if (incomingCombined !== currentCombined) {
      setSelectedIso(value.trim() ? isoForDial(parsed.dial, defaultIso) : defaultIso);
      setLocal(parsed.local);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleCountryChange = (nextIso: string) => {
    setSelectedIso(nextIso);
    const nextDial = COUNTRY_BY_ISO.get(nextIso)?.dial ?? defaultDial;
    onChange(combinePhoneValue(nextDial, local));
  };

  const handleLocalChange = (nextLocal: string) => {
    // Allow pasting a full "+<country><number>" directly into the phone input
    if (nextLocal.trim().startsWith("+")) {
      const parsed = splitPhoneValue(nextLocal, selectedDial);
      const nextIso = isoForDial(parsed.dial, selectedIso);
      setSelectedIso(nextIso);
      setLocal(parsed.local);
      onChange(combinePhoneValue(parsed.dial, parsed.local));
      return;
    }
    const cleaned = nextLocal.replace(/[^\d\s()-]/g, "");
    setLocal(cleaned);
    onChange(combinePhoneValue(selectedDial, cleaned));
  };

  return (
    <div className="flex gap-2">
      <div className="w-[9.5rem] shrink-0">
        <select
          id={`${id}-country`}
          aria-label="Country dial code"
          value={selectedIso}
          onChange={(e) => handleCountryChange(e.target.value)}
          className="paw-select !px-2.5 text-sm font-semibold"
        >
          <optgroup label="Popular">
            {POPULAR_COUNTRIES.map((c) => (
              <option key={c.iso} value={c.iso}>
                {c.flag} {c.iso} ({c.dial})
              </option>
            ))}
          </optgroup>
          <optgroup label="All Countries (A–Z)">
            {OTHER_COUNTRIES.map((c) => (
              <option key={c.iso} value={c.iso}>
                {c.flag} {c.name} ({c.dial})
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <input
        id={id}
        name={name}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        autoCorrect="off"
        aria-describedby={ariaDescribedBy}
        required={required}
        value={local}
        onChange={(e) => handleLocalChange(e.target.value)}
        placeholder={placeholder}
        className="paw-input flex-1"
      />
    </div>
  );
}
