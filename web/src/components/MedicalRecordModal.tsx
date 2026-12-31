"use client";

import { useEffect, useState } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { ModalDialog } from "./ModalDialog";
import type {
  MedicalRecord,
  MedicalRecordInput,
  MedicalRecordType,
  Pet,
  PrescriptionItem,
} from "@/lib/types";

interface MedicalRecordModalProps {
  open: boolean;
  onClose: () => void;
  pet: Pet;
  existingRecord?: MedicalRecord | null;
  onSave: (input: MedicalRecordInput, existingRecordId?: string) => Promise<void>;
}

const EMPTY_RX: PrescriptionItem = {
  drug: "",
  dose: "",
  frequency: "",
  duration: "",
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function MedicalRecordModal({
  open,
  onClose,
  pet,
  existingRecord,
  onSave,
}: MedicalRecordModalProps) {
  const [recordType, setRecordType] = useState<MedicalRecordType>("visit_soap");
  const [visitDate, setVisitDate] = useState(todayIsoDate());
  const [title, setTitle] = useState("");
  const [subjective, setSubjective] = useState("");
  const [tempC, setTempC] = useState("");
  const [hrBpm, setHrBpm] = useState("");
  const [rrRpm, setRrRpm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [assessment, setAssessment] = useState("");
  const [plan, setPlan] = useState("");

  // Vaccination fields
  const [vaccineName, setVaccineName] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");

  // Prescriptions
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);

  // Shared vs. Private
  const [dischargeSummary, setDischargeSummary] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (existingRecord) {
      setRecordType(existingRecord.record_type);
      setVisitDate(existingRecord.visit_date);
      setTitle(existingRecord.title);
      setSubjective(existingRecord.subjective);
      setTempC(
        existingRecord.objective?.temp_c != null
          ? String(existingRecord.objective.temp_c)
          : ""
      );
      setHrBpm(
        existingRecord.objective?.heart_rate_bpm != null
          ? String(existingRecord.objective.heart_rate_bpm)
          : ""
      );
      setRrRpm(
        existingRecord.objective?.resp_rate_rpm != null
          ? String(existingRecord.objective.resp_rate_rpm)
          : ""
      );
      setWeightKg(
        existingRecord.objective?.weight_kg != null
          ? String(existingRecord.objective.weight_kg)
          : ""
      );
      setAssessment(existingRecord.assessment);
      setPlan(existingRecord.plan);
      setVaccineName(existingRecord.vaccine_details?.vaccine_name ?? "");
      setBatchNo(existingRecord.vaccine_details?.batch_no ?? "");
      setNextDueDate(existingRecord.vaccine_details?.next_due_date ?? "");
      setPrescriptions(existingRecord.prescriptions ?? []);
      setDischargeSummary(existingRecord.discharge_summary);
      setPrivateNotes(existingRecord.private_clinic_notes ?? "");
    } else {
      setRecordType("visit_soap");
      setVisitDate(todayIsoDate());
      setTitle("");
      setSubjective("");
      setTempC("");
      setHrBpm("");
      setRrRpm("");
      setWeightKg(pet.weight_kg != null ? String(pet.weight_kg) : "");
      setAssessment("");
      setPlan("");
      setVaccineName("");
      setBatchNo("");
      setNextDueDate("");
      setPrescriptions([]);
      setDischargeSummary("");
      setPrivateNotes("");
    }
  }, [open, existingRecord, pet]);

  const parseNum = (v: string): number | null => {
    if (!v.trim()) return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a concise visit or record title.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const input: MedicalRecordInput = {
        pet_id: pet.id,
        record_type: recordType,
        visit_date: visitDate || todayIsoDate(),
        title: title.trim(),
        subjective: subjective.trim(),
        objective: {
          temp_c: parseNum(tempC),
          heart_rate_bpm: parseNum(hrBpm),
          resp_rate_rpm: parseNum(rrRpm),
          weight_kg: parseNum(weightKg),
        },
        assessment: assessment.trim(),
        plan: plan.trim(),
        vaccine_details:
          recordType === "vaccination" && vaccineName.trim()
            ? {
                vaccine_name: vaccineName.trim(),
                batch_no: batchNo.trim(),
                next_due_date: nextDueDate.trim(),
              }
            : null,
        prescriptions: prescriptions.filter((rx) => rx.drug.trim()),
        discharge_summary: dischargeSummary.trim(),
        private_clinic_notes: privateNotes.trim(),
      };
      await onSave(input, existingRecord?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save medical record.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="lg"
      title={existingRecord ? `Edit Medical Record — ${pet.name}` : `New Medical Record — ${pet.name}`}
      subtitle="Saved entries immediately update the pet's portable chart and log an immutable audit entry."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        ) : null}

        {pet.allergies.length > 0 ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900">
            Allergy Reminder for {pet.name}: {pet.allergies.join(" • ")}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="rec-type" className="mb-1 block text-sm font-semibold text-slate-800">
              Record Type
            </label>
            <select
              id="rec-type"
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as MedicalRecordType)}
              className="paw-select"
            >
              <option value="visit_soap">SOAP Exam / Visit</option>
              <option value="vaccination">Vaccination</option>
              <option value="medication">Medication / Refill</option>
              <option value="lab_result">Lab / Diagnostics</option>
              <option value="surgery">Surgery / Procedure</option>
              <option value="weight_check">Weight / Vitals Check</option>
            </select>
          </div>

          <div>
            <label htmlFor="rec-date" className="mb-1 block text-sm font-semibold text-slate-800">
              Visit Date
            </label>
            <input
              id="rec-date"
              type="date"
              required
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="paw-input"
            />
          </div>

          <div>
            <label htmlFor="rec-title" className="mb-1 block text-sm font-semibold text-slate-800">
              Visit / Record Title <span aria-hidden="true" className="text-rose-600">*</span>
            </label>
            <input
              id="rec-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Acute Ear Infection Exam"
              className="paw-input"
              autoFocus
            />
          </div>
        </div>

        {/* Vitals (Objective) */}
        <fieldset className="rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            Objective Vitals (weight syncs to pet profile)
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="v-weight" className="mb-1 block text-xs font-semibold text-slate-700">
                Weight (kg)
              </label>
              <input
                id="v-weight"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="31.4"
                className="paw-input"
              />
            </div>
            <div>
              <label htmlFor="v-temp" className="mb-1 block text-xs font-semibold text-slate-700">
                Temp (°C)
              </label>
              <input
                id="v-temp"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={tempC}
                onChange={(e) => setTempC(e.target.value)}
                placeholder="38.5"
                className="paw-input"
              />
            </div>
            <div>
              <label htmlFor="v-hr" className="mb-1 block text-xs font-semibold text-slate-700">
                Heart Rate (bpm)
              </label>
              <input
                id="v-hr"
                type="number"
                inputMode="numeric"
                value={hrBpm}
                onChange={(e) => setHrBpm(e.target.value)}
                placeholder="88"
                className="paw-input"
              />
            </div>
            <div>
              <label htmlFor="v-rr" className="mb-1 block text-xs font-semibold text-slate-700">
                Resp Rate (rpm)
              </label>
              <input
                id="v-rr"
                type="number"
                inputMode="numeric"
                value={rrRpm}
                onChange={(e) => setRrRpm(e.target.value)}
                placeholder="22"
                className="paw-input"
              />
            </div>
          </div>
        </fieldset>

        {/* Vaccination details when vaccination selected */}
        {recordType === "vaccination" ? (
          <fieldset className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
              Vaccination Details
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="vac-name" className="mb-1 block text-xs font-semibold text-slate-700">
                  Vaccine Name
                </label>
                <input
                  id="vac-name"
                  type="text"
                  required
                  value={vaccineName}
                  onChange={(e) => setVaccineName(e.target.value)}
                  placeholder="e.g., DHPP / Nobivac Rabies"
                  className="paw-input"
                />
              </div>
              <div>
                <label htmlFor="vac-batch" className="mb-1 block text-xs font-semibold text-slate-700">
                  Lot / Batch #
                </label>
                <input
                  id="vac-batch"
                  type="text"
                  autoCorrect="off"
                  value={batchNo}
                  onChange={(e) => setBatchNo(e.target.value)}
                  placeholder="e.g., NBV-26-8812"
                  className="paw-input font-mono"
                />
              </div>
              <div>
                <label htmlFor="vac-due" className="mb-1 block text-xs font-semibold text-slate-700">
                  Next Due Date
                </label>
                <input
                  id="vac-due"
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="paw-input"
                />
              </div>
            </div>
          </fieldset>
        ) : null}

        {/* SOAP Clinical Notes */}
        <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            Clinical Notes (SOAP)
          </legend>
          <div>
            <label htmlFor="soap-s" className="mb-1 block text-xs font-semibold text-slate-700">
              Subjective (Presenting complaint &amp; history)
            </label>
            <textarea
              id="soap-s"
              value={subjective}
              onChange={(e) => setSubjective(e.target.value)}
              placeholder="Owner observations, duration of symptoms, appetite/energy..."
              className="paw-textarea !min-h-[4.5rem]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="soap-a" className="mb-1 block text-xs font-semibold text-slate-700">
                Assessment (Diagnosis / Differential)
              </label>
              <textarea
                id="soap-a"
                value={assessment}
                onChange={(e) => setAssessment(e.target.value)}
                placeholder="Clinical findings and working diagnosis..."
                className="paw-textarea !min-h-[4.5rem]"
              />
            </div>
            <div>
              <label htmlFor="soap-p" className="mb-1 block text-xs font-semibold text-slate-700">
                Plan (Treatment &amp; Follow-up)
              </label>
              <textarea
                id="soap-p"
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                placeholder="Procedures performed, follow-up interval, monitoring..."
                className="paw-textarea !min-h-[4.5rem]"
              />
            </div>
          </div>
        </fieldset>

        {/* Prescriptions */}
        <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            Prescriptions / Dispensed Meds
          </legend>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600">
              Added prescriptions display cleanly in the pet owner&apos;s care instructions.
            </span>
            <button
              type="button"
              onClick={() => setPrescriptions((prev) => [...prev, { ...EMPTY_RX }])}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Rx
            </button>
          </div>
          {prescriptions.map((rx, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1.2fr_0.8fr_1fr_0.8fr_auto]">
              <input
                aria-label={`Prescription ${idx + 1} drug`}
                type="text"
                value={rx.drug}
                onChange={(e) =>
                  setPrescriptions((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, drug: e.target.value } : item))
                  )
                }
                placeholder="Drug name"
                className="paw-input"
              />
              <input
                aria-label={`Prescription ${idx + 1} dose`}
                type="text"
                value={rx.dose}
                onChange={(e) =>
                  setPrescriptions((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, dose: e.target.value } : item))
                  )
                }
                placeholder="Dose"
                className="paw-input"
              />
              <input
                aria-label={`Prescription ${idx + 1} frequency`}
                type="text"
                value={rx.frequency}
                onChange={(e) =>
                  setPrescriptions((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, frequency: e.target.value } : item
                    )
                  )
                }
                placeholder="Frequency"
                className="paw-input"
              />
              <input
                aria-label={`Prescription ${idx + 1} duration`}
                type="text"
                value={rx.duration}
                onChange={(e) =>
                  setPrescriptions((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, duration: e.target.value } : item
                    )
                  )
                }
                placeholder="Duration"
                className="paw-input"
              />
              <button
                type="button"
                onClick={() =>
                  setPrescriptions((prev) => prev.filter((_, i) => i !== idx))
                }
                aria-label={`Remove prescription ${idx + 1}`}
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </fieldset>

        {/* Owner Discharge Summary vs Private Clinic Notes */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
            <label
              htmlFor="discharge-summary"
              className="mb-1 block text-sm font-bold text-teal-950"
            >
              Pawrent Discharge Summary (Shared with Pawrent)
            </label>
            <p className="mb-2 text-xs text-teal-800/80">
              Plain-English takeaway shown prominently on the owner&apos;s app.
            </p>
            <textarea
              id="discharge-summary"
              value={dischargeSummary}
              onChange={(e) => setDischargeSummary(e.target.value)}
              placeholder="Summarize care instructions, warning signs, and when to return..."
              className="paw-textarea"
            />
          </div>

          <div className="rounded-2xl border border-slate-300 bg-slate-50 p-4">
            <label
              htmlFor="private-notes"
              className="mb-1 flex items-center gap-1.5 text-sm font-bold text-slate-900"
            >
              <Lock className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
              <span>Clinic-Only Private Notes (Hidden from Pawrent)</span>
            </label>
            <p className="mb-2 text-xs text-slate-600">
              Stored in an isolated RLS table visible exclusively to your clinic.
            </p>
            <textarea
              id="private-notes"
              value={privateNotes}
              onChange={(e) => setPrivateNotes(e.target.value)}
              placeholder="Internal staff reminders, follow-up preferences, or billing codes..."
              className="paw-textarea"
            />
          </div>
        </div>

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
            disabled={submitting}
            className="min-h-12 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : existingRecord
                ? "Update Medical Record"
                : "Publish Medical Record"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
