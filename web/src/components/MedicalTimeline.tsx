"use client";

import {
  Activity,
  Building2,
  Calendar,
  Edit3,
  FileText,
  Lock,
  Pill,
  Syringe,
} from "lucide-react";
import {
  formatRecordTypeLabel,
  type MedicalRecord,
} from "@/lib/types";

interface MedicalTimelineProps {
  records: MedicalRecord[];
  viewerMode: "owner" | "vet";
  viewerClinicId?: string | null;
  onEditRecord?: (record: MedicalRecord) => void;
}

export function MedicalTimeline({
  records,
  viewerMode,
  viewerClinicId,
  onEditRecord,
}: MedicalTimelineProps) {
  if (records.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
        <FileText className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
        <h3 className="mt-3 text-sm font-bold text-slate-800">No medical records yet</h3>
        <p className="mt-1 text-xs text-slate-600">
          {viewerMode === "vet"
            ? "Add the first SOAP exam, vaccination, or vitals entry for this pet."
            : "Records added by verified veterinary clinics during visits will appear here automatically."}
        </p>
      </div>
    );
  }

  return (
    <ol className="space-y-4">
      {records.map((rec) => {
        const isVaccine = rec.record_type === "vaccination";
        const canEdit =
          viewerMode === "vet" &&
          Boolean(onEditRecord) &&
          viewerClinicId === rec.clinic_id;

        const hasVitals =
          rec.objective?.weight_kg != null ||
          rec.objective?.temp_c != null ||
          rec.objective?.heart_rate_bpm != null ||
          rec.objective?.resp_rate_rpm != null;

        return (
          <li
            key={rec.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isVaccine
                        ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                        : "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
                    }`}
                  >
                    {isVaccine ? (
                      <Syringe className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {formatRecordTypeLabel(rec.record_type)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {rec.visit_date}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{rec.title}</h3>
                <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span className="font-semibold text-slate-700">{rec.clinic_name}</span>
                  <span>•</span>
                  <span>{rec.author_name}</span>
                </p>
              </div>

              {canEdit ? (
                <button
                  type="button"
                  onClick={() => onEditRecord?.(rec)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Record
                </button>
              ) : null}
            </div>

            {/* Owner-friendly Discharge Summary */}
            {rec.discharge_summary ? (
              <div className="mt-4 rounded-xl border border-teal-200/80 bg-teal-50/50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                  Discharge Summary &amp; Home Care
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-800">
                  {rec.discharge_summary}
                </p>
              </div>
            ) : null}

            {/* Vaccination Details */}
            {rec.vaccine_details ? (
              <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="block font-semibold text-emerald-900">Vaccine</span>
                  <span className="text-slate-800">{rec.vaccine_details.vaccine_name}</span>
                </div>
                <div>
                  <span className="block font-semibold text-emerald-900">Lot / Batch #</span>
                  <span className="font-mono text-slate-800">
                    {rec.vaccine_details.batch_no || "—"}
                  </span>
                </div>
                <div>
                  <span className="block font-semibold text-emerald-900">Next Due</span>
                  <span className="font-semibold text-emerald-900">
                    {rec.vaccine_details.next_due_date || "—"}
                  </span>
                </div>
              </div>
            ) : null}

            {/* Objective Vitals */}
            {hasVitals ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {rec.objective.weight_kg != null ? (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    Weight: {rec.objective.weight_kg} kg
                  </span>
                ) : null}
                {rec.objective.temp_c != null ? (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    Temp: {rec.objective.temp_c} °C
                  </span>
                ) : null}
                {rec.objective.heart_rate_bpm != null ? (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    HR: {rec.objective.heart_rate_bpm} bpm
                  </span>
                ) : null}
                {rec.objective.resp_rate_rpm != null ? (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    RR: {rec.objective.resp_rate_rpm} rpm
                  </span>
                ) : null}
              </div>
            ) : null}

            {/* Prescriptions */}
            {rec.prescriptions && rec.prescriptions.length > 0 ? (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Pill className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  Prescriptions
                </p>
                <ul className="space-y-1.5">
                  {rec.prescriptions.map((rx, i) => (
                    <li
                      key={i}
                      className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-700"
                    >
                      <span className="font-semibold text-slate-900">
                        {rx.drug} {rx.dose ? `— ${rx.dose}` : ""}
                      </span>
                      <span className="text-slate-600">
                        {[rx.frequency, rx.duration].filter(Boolean).join(" • ")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Clinical SOAP details */}
            {rec.subjective || rec.assessment || rec.plan ? (
              <details className="mt-3 group" open={viewerMode === "vet"}>
                <summary className="cursor-pointer text-xs font-semibold text-teal-800 hover:underline">
                  {viewerMode === "vet" ? "Clinical SOAP Notes" : "View Detailed Clinical SOAP Notes"}
                </summary>
                <div className="mt-2.5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs sm:grid-cols-3">
                  <div>
                    <span className="block font-bold uppercase tracking-wider text-slate-500">
                      Subjective
                    </span>
                    <p className="mt-1 leading-relaxed text-slate-700">
                      {rec.subjective || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="block font-bold uppercase tracking-wider text-slate-500">
                      Assessment
                    </span>
                    <p className="mt-1 leading-relaxed text-slate-700">
                      {rec.assessment || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="block font-bold uppercase tracking-wider text-slate-500">
                      Plan
                    </span>
                    <p className="mt-1 leading-relaxed text-slate-700">
                      {rec.plan || "—"}
                    </p>
                  </div>
                </div>
              </details>
            ) : null}

            {/* Private Clinic Notes (ONLY visible to authoring clinic in Vet mode) */}
            {viewerMode === "vet" && rec.private_clinic_notes ? (
              <div className="mt-3 rounded-xl border border-slate-300 bg-slate-100/80 p-3 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Lock className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                  Clinic-Only Private Note (Not visible to Pet Owner)
                </p>
                <p className="mt-1 text-slate-700">{rec.private_clinic_notes}</p>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
