"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ModalDialog } from "./ModalDialog";
import type {
  MedicationEntry,
  Pet,
  PetInput,
  PetSex,
  PetSpecies,
} from "@/lib/types";

interface PetFormModalProps {
  open: boolean;
  onClose: () => void;
  existingPet?: Pet | null;
  onSave: (input: PetInput, existingPetId?: string) => Promise<void>;
}

const EMPTY_MED: MedicationEntry = { name: "", dosage: "", frequency: "" };

function splitTags(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function PetFormModal({
  open,
  onClose,
  existingPet,
  onSave,
}: PetFormModalProps) {
  const [name, setName] = useState("");
  const [species, setSpecies] = useState<PetSpecies>("dog");
  const [breed, setBreed] = useState("");
  const [dob, setDob] = useState("");
  const [dobEstimated, setDobEstimated] = useState(false);
  const [sex, setSex] = useState<PetSex>("unknown");
  const [weightKg, setWeightKg] = useState("");
  const [colorMarkings, setColorMarkings] = useState("");
  const [microchipId, setMicrochipId] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [allergiesText, setAllergiesText] = useState("");
  const [knownIssuesText, setKnownIssuesText] = useState("");
  const [medications, setMedications] = useState<MedicationEntry[]>([]);
  const [dietNotes, setDietNotes] = useState("");
  const [behavioralNotes, setBehavioralNotes] = useState("");
  const [insuranceProvider, setInsuranceProvider] = useState("");
  const [insurancePolicyNo, setInsurancePolicyNo] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (existingPet) {
      setName(existingPet.name);
      setSpecies(existingPet.species);
      setBreed(existingPet.breed);
      setDob(existingPet.date_of_birth ?? "");
      setDobEstimated(existingPet.dob_estimated);
      setSex(existingPet.sex);
      setWeightKg(existingPet.weight_kg != null ? String(existingPet.weight_kg) : "");
      setColorMarkings(existingPet.color_markings);
      setMicrochipId(existingPet.microchip_id);
      setBloodType(existingPet.blood_type);
      setAllergiesText(existingPet.allergies.join(", "));
      setKnownIssuesText(existingPet.known_issues.join(", "));
      setMedications(existingPet.current_medications ?? []);
      setDietNotes(existingPet.diet_notes);
      setBehavioralNotes(existingPet.behavioral_notes);
      setInsuranceProvider(existingPet.insurance_provider);
      setInsurancePolicyNo(existingPet.insurance_policy_no);
      setEmergencyContactName(existingPet.emergency_contact_name);
      setEmergencyContactPhone(existingPet.emergency_contact_phone);
    } else {
      setName("");
      setSpecies("dog");
      setBreed("");
      setDob("");
      setDobEstimated(false);
      setSex("unknown");
      setWeightKg("");
      setColorMarkings("");
      setMicrochipId("");
      setBloodType("");
      setAllergiesText("");
      setKnownIssuesText("");
      setMedications([]);
      setDietNotes("");
      setBehavioralNotes("");
      setInsuranceProvider("");
      setInsurancePolicyNo("");
      setEmergencyContactName("");
      setEmergencyContactPhone("");
    }
  }, [open, existingPet]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your pet's name.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const parsedWeight = weightKg.trim() ? Number(weightKg) : null;
      const input: PetInput = {
        name: name.trim(),
        species,
        breed: breed.trim() || "Mixed / Unknown",
        date_of_birth: dob.trim() || null,
        dob_estimated: dobEstimated,
        sex,
        weight_kg: parsedWeight && !Number.isNaN(parsedWeight) ? parsedWeight : null,
        color_markings: colorMarkings.trim(),
        microchip_id: microchipId.trim(),
        blood_type: bloodType.trim(),
        allergies: splitTags(allergiesText),
        known_issues: splitTags(knownIssuesText),
        current_medications: medications.filter((m) => m.name.trim()),
        diet_notes: dietNotes.trim(),
        behavioral_notes: behavioralNotes.trim(),
        insurance_provider: insuranceProvider.trim(),
        insurance_policy_no: insurancePolicyNo.trim(),
        emergency_contact_name: emergencyContactName.trim(),
        emergency_contact_phone: emergencyContactPhone.trim(),
        photo_url: existingPet?.photo_url ?? "",
      };
      await onSave(input, existingPet?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save pet.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="lg"
      title={existingPet ? `Edit ${existingPet.name}'s Profile` : "Register a New Pet"}
      subtitle="Provide accurate identity, clinical baseline, and handling notes so vets can treat your pet safely."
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

        {/* Section 1: Identity & Emergency */}
        <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            1. Identity &amp; Emergency
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pet-name" className="mb-1 block text-sm font-semibold text-slate-800">
                Pet Name <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <input
                id="pet-name"
                name="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Milo"
                className="paw-input"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="pet-species" className="mb-1 block text-sm font-semibold text-slate-800">
                Species <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <select
                id="pet-species"
                name="species"
                value={species}
                onChange={(e) => setSpecies(e.target.value as PetSpecies)}
                className="paw-select"
              >
                <option value="dog">Dog</option>
                <option value="cat">Cat</option>
                <option value="bird">Bird</option>
                <option value="rabbit">Rabbit</option>
                <option value="reptile">Reptile</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="pet-breed" className="mb-1 block text-sm font-semibold text-slate-800">
                Breed
              </label>
              <input
                id="pet-breed"
                name="breed"
                type="text"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="e.g., Golden Retriever"
                className="paw-input"
              />
            </div>

            <div>
              <label htmlFor="pet-sex" className="mb-1 block text-sm font-semibold text-slate-800">
                Sex &amp; Spay/Neuter Status
              </label>
              <select
                id="pet-sex"
                name="sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as PetSex)}
                className="paw-select"
              >
                <option value="neutered_male">Male (Neutered)</option>
                <option value="intact_male">Male (Intact)</option>
                <option value="spayed_female">Female (Spayed)</option>
                <option value="intact_female">Female (Intact)</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>

            <div>
              <label htmlFor="pet-dob" className="mb-1 block text-sm font-semibold text-slate-800">
                Date of Birth
              </label>
              <input
                id="pet-dob"
                name="date_of_birth"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="paw-input"
              />
              <div className="mt-2 flex items-center gap-2">
                <input
                  id="pet-dob-est"
                  type="checkbox"
                  checked={dobEstimated}
                  onChange={(e) => setDobEstimated(e.target.checked)}
                  className="h-4 w-4 accent-teal-700"
                />
                <label htmlFor="pet-dob-est" className="text-xs font-medium text-slate-600">
                  Date of birth is estimated
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="pet-weight" className="mb-1 block text-sm font-semibold text-slate-800">
                Current Weight (kg)
              </label>
              <input
                id="pet-weight"
                name="weight_kg"
                type="number"
                step="0.1"
                min="0"
                inputMode="decimal"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="e.g., 18.5"
                className="paw-input"
              />
            </div>

            <div>
              <label htmlFor="pet-microchip" className="mb-1 block text-sm font-semibold text-slate-800">
                Microchip ID (15-digit ISO)
              </label>
              <input
                id="pet-microchip"
                name="microchip_id"
                type="text"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={microchipId}
                onChange={(e) => setMicrochipId(e.target.value)}
                placeholder="e.g., 985112004921847"
                className="paw-input font-mono"
              />
            </div>

            <div>
              <label htmlFor="pet-color" className="mb-1 block text-sm font-semibold text-slate-800">
                Coat Color &amp; Markings
              </label>
              <input
                id="pet-color"
                name="color_markings"
                type="text"
                value={colorMarkings}
                onChange={(e) => setColorMarkings(e.target.value)}
                placeholder="e.g., Golden coat, white chest blaze"
                className="paw-input"
              />
            </div>
          </div>
        </fieldset>

        {/* Section 2: Clinical Baseline */}
        <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            2. Clinical Baseline (Shown prominently to Vets)
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pet-allergies" className="mb-1 block text-sm font-semibold text-slate-800">
                Allergies (comma-separated)
              </label>
              <p id="allergies-hint" className="mb-1 text-xs text-slate-500">
                Medications, food, or environmental — triggers a red alert banner for vets.
              </p>
              <input
                id="pet-allergies"
                aria-describedby="allergies-hint"
                type="text"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                placeholder="e.g., Penicillin, Chicken meal"
                className="paw-input"
              />
            </div>

            <div>
              <label htmlFor="pet-issues" className="mb-1 block text-sm font-semibold text-slate-800">
                Known Conditions / Issues (comma-separated)
              </label>
              <p id="issues-hint" className="mb-1 text-xs text-slate-500">
                Chronic conditions, past injuries, or recurring issues.
              </p>
              <input
                id="pet-issues"
                aria-describedby="issues-hint"
                type="text"
                value={knownIssuesText}
                onChange={(e) => setKnownIssuesText(e.target.value)}
                placeholder="e.g., Mild hip dysplasia, Heart murmur"
                className="paw-input"
              />
            </div>

            <div>
              <label htmlFor="pet-blood" className="mb-1 block text-sm font-semibold text-slate-800">
                Blood Type (if known)
              </label>
              <input
                id="pet-blood"
                type="text"
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value)}
                placeholder="e.g., DEA 1.1 Positive / Type A"
                className="paw-input"
              />
            </div>

            <div>
              <label htmlFor="pet-insurance" className="mb-1 block text-sm font-semibold text-slate-800">
                Pet Insurance Provider &amp; Policy #
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="pet-insurance"
                  type="text"
                  value={insuranceProvider}
                  onChange={(e) => setInsuranceProvider(e.target.value)}
                  placeholder="Provider"
                  className="paw-input"
                />
                <input
                  aria-label="Insurance policy number"
                  type="text"
                  autoCorrect="off"
                  value={insurancePolicyNo}
                  onChange={(e) => setInsurancePolicyNo(e.target.value)}
                  placeholder="Policy #"
                  className="paw-input"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Ongoing Medications</span>
              <button
                type="button"
                onClick={() => setMedications((prev) => [...prev, { ...EMPTY_MED }])}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add medication
              </button>
            </div>
            {medications.length === 0 ? (
              <p className="text-xs text-slate-500">No ongoing medications listed.</p>
            ) : (
              <div className="space-y-2">
                {medications.map((med, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_0.7fr_1fr_auto]">
                    <input
                      aria-label={`Medication ${idx + 1} name`}
                      type="text"
                      value={med.name}
                      onChange={(e) =>
                        setMedications((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, name: e.target.value } : m))
                        )
                      }
                      placeholder="Medication name"
                      className="paw-input"
                    />
                    <input
                      aria-label={`Medication ${idx + 1} dosage`}
                      type="text"
                      value={med.dosage}
                      onChange={(e) =>
                        setMedications((prev) =>
                          prev.map((m, i) => (i === idx ? { ...m, dosage: e.target.value } : m))
                        )
                      }
                      placeholder="Dosage (e.g., 16mg)"
                      className="paw-input"
                    />
                    <input
                      aria-label={`Medication ${idx + 1} frequency`}
                      type="text"
                      value={med.frequency}
                      onChange={(e) =>
                        setMedications((prev) =>
                          prev.map((m, i) =>
                            i === idx ? { ...m, frequency: e.target.value } : m
                          )
                        )
                      }
                      placeholder="Frequency (e.g., Once daily)"
                      className="paw-input"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMedications((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove medication ${idx + 1}`}
                      className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </fieldset>

        {/* Section 3: Care, Behavior & Emergency Contact */}
        <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-800">
            3. Diet, Behavior &amp; Emergency Contact
          </legend>

          <div>
            <label htmlFor="pet-behavior" className="mb-1 block text-sm font-semibold text-slate-800">
              Behavioral &amp; Clinic Handling Notes
            </label>
            <textarea
              id="pet-behavior"
              value={behavioralNotes}
              onChange={(e) => setBehavioralNotes(e.target.value)}
              placeholder="e.g., Anxious around other dogs, needs muzzle for nail trims, loves peanut butter..."
              className="paw-textarea"
            />
          </div>

          <div>
            <label htmlFor="pet-diet" className="mb-1 block text-sm font-semibold text-slate-800">
              Diet &amp; Feeding Schedule
            </label>
            <textarea
              id="pet-diet"
              value={dietNotes}
              onChange={(e) => setDietNotes(e.target.value)}
              placeholder="Food brand, wet/dry portions, treat restrictions..."
              className="paw-textarea"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ec-name" className="mb-1 block text-sm font-semibold text-slate-800">
                Emergency Contact Name
              </label>
              <input
                id="ec-name"
                type="text"
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="Co-owner or family member"
                className="paw-input"
              />
            </div>
            <div>
              <label htmlFor="ec-phone" className="mb-1 block text-sm font-semibold text-slate-800">
                Emergency Contact Phone
              </label>
              <input
                id="ec-phone"
                type="tel"
                autoComplete="tel"
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                placeholder="+1 (415) 555-0199"
                className="paw-input"
              />
            </div>
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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
              : existingPet
                ? "Save Pet Changes"
                : "Register Pet"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
