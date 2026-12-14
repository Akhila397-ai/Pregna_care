import React, { useState } from 'react';
import type { Appointment, CareVisibility } from '@/features/doctor/types/doctor.types';
import type {
  ConsultationNote,
  CreatePrescriptionPayload,
  MealTiming,
  MedicationRoute,
  Prescription,
  PrescriptionMedication,
  PrescriptionStatus,
  UpdatePrescriptionPayload,
} from '../types/care.types';

interface DoctorPrescriptionModalProps {
  patientId: string;
  patientName: string;
  consultations: ConsultationNote[];
  appointments: Appointment[];
  editingPrescription?: Prescription | null;
  initialConsultationNoteId?: string;
  initialAppointmentId?: string;
  saving?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSave: (
    payload: CreatePrescriptionPayload | UpdatePrescriptionPayload,
    prescriptionId?: string
  ) => Promise<void>;
}

const todayYmd = () => new Date().toISOString().slice(0, 10);

const ROUTE_OPTIONS: Array<{ value: MedicationRoute; label: string }> = [
  { value: 'oral', label: 'Oral' },
  { value: 'topical', label: 'Topical' },
  { value: 'intravenous', label: 'Intravenous (IV)' },
  { value: 'intramuscular', label: 'Intramuscular (IM)' },
  { value: 'subcutaneous', label: 'Subcutaneous' },
  { value: 'inhalation', label: 'Inhalation' },
  { value: 'ophthalmic', label: 'Ophthalmic (Eye)' },
  { value: 'otic', label: 'Otic (Ear)' },
  { value: 'nasal', label: 'Nasal' },
  { value: 'other', label: 'Other' },
];

const MEAL_TIMING_OPTIONS: Array<{ value: MealTiming; label: string }> = [
  { value: 'before_food', label: 'Before Food' },
  { value: 'after_food', label: 'After Food' },
  { value: 'with_food', label: 'With Food' },
  { value: 'anytime', label: 'Anytime / As Directed' },
];

const createEmptyMedication = (): PrescriptionMedication => ({
  medicationName: '',
  dosage: '',
  frequency: '',
  route: 'oral',
  duration: '',
  startDate: todayYmd(),
  endDate: '',
  mealTiming: 'after_food',
  instructions: '',
  status: 'active',
});

export const DoctorPrescriptionModal: React.FC<
  DoctorPrescriptionModalProps
> = ({
  patientId,
  patientName,
  consultations,
  appointments,
  editingPrescription,
  initialConsultationNoteId = '',
  initialAppointmentId = '',
  saving = false,
  serverError = null,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(editingPrescription);
  const isPublishedEdit = Boolean(
    editingPrescription && editingPrescription.status !== 'draft'
  );

  const [prescriptionDate, setPrescriptionDate] = useState(
    editingPrescription?.prescriptionDate?.slice(0, 10) || todayYmd()
  );
  const [consultationNoteId, setConsultationNoteId] = useState(
    editingPrescription?.consultationNoteId || initialConsultationNoteId || ''
  );
  const [appointmentId, setAppointmentId] = useState(
    editingPrescription?.appointmentId || initialAppointmentId || ''
  );
  const [medications, setMedications] = useState<PrescriptionMedication[]>(() => {
    if (editingPrescription && editingPrescription.medications.length > 0) {
      return editingPrescription.medications.map((m) => ({
        medicationName: m.medicationName,
        dosage: m.dosage,
        frequency: m.frequency,
        route: m.route || 'oral',
        duration: m.duration,
        startDate: m.startDate ? m.startDate.slice(0, 10) : '',
        endDate: m.endDate ? m.endDate.slice(0, 10) : '',
        mealTiming: m.mealTiming || 'anytime',
        instructions: m.instructions || '',
        status: m.status || 'active',
      }));
    }
    return [createEmptyMedication()];
  });
  const [generalInstructions, setGeneralInstructions] = useState(
    editingPrescription?.generalInstructions || ''
  );
  const [status, setStatus] = useState<PrescriptionStatus>(
    editingPrescription?.status || 'active'
  );
  const [visibility, setVisibility] = useState<CareVisibility>(
    editingPrescription?.visibility || 'shared_with_patient'
  );
  const [doctorVerified, setDoctorVerified] = useState<boolean>(
    Boolean(editingPrescription?.doctorVerified)
  );
  const [amendmentReason, setAmendmentReason] = useState('');
  const [reviewStep, setReviewStep] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const updateMedication = (
    index: number,
    patch: Partial<PrescriptionMedication>
  ) => {
    setMedications((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const addMedication = () => {
    setMedications((prev) => [...prev, createEmptyMedication()]);
  };

  const removeMedication = (index: number) => {
    if (medications.length <= 1) return;
    setMedications((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validateFields = (): boolean => {
    setValidationError(null);
    for (let i = 0; i < medications.length; i++) {
      const m = medications[i];
      if (
        !m.medicationName.trim() ||
        !m.dosage.trim() ||
        !m.frequency.trim() ||
        !m.duration.trim()
      ) {
        setValidationError(
          `Medication #${i + 1}: Name, dosage, frequency, and duration are all required.`
        );
        return false;
      }
      if (m.startDate && m.endDate && m.endDate < m.startDate) {
        setValidationError(
          `Medication #${i + 1}: End date cannot be earlier than start date.`
        );
        return false;
      }
    }
    const effectiveVisibility: CareVisibility =
      status === 'draft' ? 'private' : visibility;

    if (
      (status !== 'draft' || effectiveVisibility === 'shared_with_patient') &&
      !doctorVerified
    ) {
      setValidationError(
        'Please verify all medication dosages, routes, and instructions before publishing or sharing.'
      );
      return false;
    }

    if (isPublishedEdit && !amendmentReason.trim()) {
      setValidationError(
        'Please provide a clinical amendment reason when modifying an active or published prescription.'
      );
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;

    const cleanedMeds: PrescriptionMedication[] = medications.map((m) => ({
      medicationName: m.medicationName.trim(),
      dosage: m.dosage.trim(),
      frequency: m.frequency.trim(),
      route: m.route || 'oral',
      duration: m.duration.trim(),
      startDate: m.startDate || undefined,
      endDate: m.endDate || undefined,
      mealTiming: m.mealTiming || 'anytime',
      instructions: m.instructions?.trim() || undefined,
      status: m.status || 'active',
    }));

    const effectiveVisibility: CareVisibility =
      status === 'draft' ? 'private' : visibility;

    if (isEditing && editingPrescription) {
      const updatePayload: UpdatePrescriptionPayload = {
        appointmentId: appointmentId || null,
        consultationNoteId: consultationNoteId || null,
        prescriptionDate,
        medications: cleanedMeds,
        generalInstructions: generalInstructions.trim() || null,
        status,
        visibility: effectiveVisibility,
        doctorVerified,
        amendmentReason: amendmentReason.trim() || undefined,
      };
      await onSave(updatePayload, editingPrescription.id);
      return;
    }

    const createPayload: CreatePrescriptionPayload = {
      patientId,
      appointmentId: appointmentId || undefined,
      consultationNoteId: consultationNoteId || undefined,
      prescriptionDate,
      medications: cleanedMeds,
      generalInstructions: generalInstructions.trim() || undefined,
      status,
      visibility: effectiveVisibility,
      doctorVerified,
    };
    await onSave(createPayload);
  };

  const displayError = validationError || serverError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border-primary)]">
          <div>
            <h3 className="text-lg font-black text-[var(--text-primary)]">
              {isEditing ? 'Edit / Amend Prescription' : 'Create Clinical Prescription'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Patient: <strong>{patientName}</strong> · Medications must be verified by the prescribing doctor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prescription modal"
            className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-[var(--text-secondary)] flex items-center justify-center text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 overflow-y-auto p-6 space-y-5"
        >
          {displayError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {displayError}
            </div>
          )}

          {/* Header Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[var(--bg-surface)] p-4 rounded-2xl border border-[var(--border-primary)]">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                Prescription Date *
              </label>
              <input
                type="date"
                required
                value={prescriptionDate}
                onChange={(e) => setPrescriptionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                Link Consultation (Optional)
              </label>
              <select
                value={consultationNoteId}
                onChange={(e) => setConsultationNoteId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
              >
                <option value="">Standalone prescription</option>
                {consultations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.consultationDate.slice(0, 10)} · {c.summary.slice(0, 48)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                Link Appointment (Optional)
              </label>
              <select
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
              >
                <option value="">No linked appointment</option>
                {appointments.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.appointmentDate.slice(0, 10)} · {apt.timeSlot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!reviewStep ? (
            <>
              {/* Medications List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Medications ({medications.length})
                  </h4>
                  <button
                    type="button"
                    onClick={addMedication}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-xs font-bold hover:bg-emerald-600/20 cursor-pointer"
                  >
                    + Add Medication
                  </button>
                </div>

                {medications.map((med, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-[var(--text-primary)]">
                        Medication #{idx + 1}
                        {med.status === 'discontinued' && (
                          <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] bg-rose-500/10 text-rose-600 border border-rose-500/20">
                            Discontinued
                          </span>
                        )}
                      </span>
                      {medications.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMedication(idx)}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Medication Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={med.medicationName}
                          onChange={(e) =>
                            updateMedication(idx, {
                              medicationName: e.target.value,
                            })
                          }
                          placeholder="e.g., Ferrous Sulfate + Folic Acid"
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Dosage *
                        </label>
                        <input
                          type="text"
                          required
                          value={med.dosage}
                          onChange={(e) =>
                            updateMedication(idx, { dosage: e.target.value })
                          }
                          placeholder="e.g., 100 mg + 500 mcg"
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Route *
                        </label>
                        <select
                          value={med.route || 'oral'}
                          onChange={(e) =>
                            updateMedication(idx, {
                              route: e.target.value as MedicationRoute,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        >
                          {ROUTE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Frequency *
                        </label>
                        <input
                          type="text"
                          required
                          value={med.frequency}
                          onChange={(e) =>
                            updateMedication(idx, { frequency: e.target.value })
                          }
                          placeholder="e.g., Once daily (OD)"
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Duration *
                        </label>
                        <input
                          type="text"
                          required
                          value={med.duration}
                          onChange={(e) =>
                            updateMedication(idx, { duration: e.target.value })
                          }
                          placeholder="e.g., 30 days"
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Meal Timing
                        </label>
                        <select
                          value={med.mealTiming || 'anytime'}
                          onChange={(e) =>
                            updateMedication(idx, {
                              mealTiming: e.target.value as MealTiming,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        >
                          {MEAL_TIMING_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Start Date
                        </label>
                        <input
                          type="date"
                          value={med.startDate || ''}
                          onChange={(e) =>
                            updateMedication(idx, { startDate: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          End Date (Optional)
                        </label>
                        <input
                          type="date"
                          value={med.endDate || ''}
                          onChange={(e) =>
                            updateMedication(idx, { endDate: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        />
                      </div>

                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                          Specific Medication Instructions
                        </label>
                        <input
                          type="text"
                          value={med.instructions || ''}
                          onChange={(e) =>
                            updateMedication(idx, {
                              instructions: e.target.value,
                            })
                          }
                          placeholder="e.g., Avoid taking simultaneously with calcium supplements"
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* General Instructions & Status */}
              <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                    General Prescription Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={generalInstructions}
                    onChange={(e) => setGeneralInstructions(e.target.value)}
                    placeholder="Diet, hydration, follow-up labs, or medication precautions..."
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                      Prescription Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => {
                        const next = e.target.value as PrescriptionStatus;
                        setStatus(next);
                        if (next === 'draft') setVisibility('private');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="draft">Draft (Doctor Only)</option>
                      <option value="active">Active Prescription</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                      Patient Sharing
                    </label>
                    <select
                      value={status === 'draft' ? 'private' : visibility}
                      disabled={status === 'draft'}
                      onChange={(e) =>
                        setVisibility(e.target.value as CareVisibility)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] disabled:opacity-60"
                    >
                      <option value="private">Private (Not Shared Yet)</option>
                      <option value="shared_with_patient">
                        Share with Patient (Allows Patient PDF Download)
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Complete Review Summary Before Saving */
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-[var(--text-primary)]">
                  Verify Complete Prescription Summary
                </h4>
                <button
                  type="button"
                  onClick={() => setReviewStep(false)}
                  className="text-xs font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer"
                >
                  Edit Medications
                </button>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Patient: <strong>{patientName}</strong> · Date: {prescriptionDate} · Status:{' '}
                <strong className="uppercase">{status}</strong>
              </p>
              <div className="space-y-2">
                {medications.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-3 text-xs space-y-0.5"
                  >
                    <p className="font-bold text-[var(--text-primary)]">
                      {idx + 1}. {m.medicationName} — {m.dosage} ({m.route || 'oral'})
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      {m.frequency} · Duration: {m.duration} ·{' '}
                      {(m.mealTiming || 'anytime').replace(/_/g, ' ')}
                    </p>
                    {(m.startDate || m.endDate) && (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Start: {m.startDate || 'Not set'}
                        {m.endDate ? ` · End: ${m.endDate}` : ''}
                      </p>
                    )}
                    {m.instructions && (
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Instructions: {m.instructions}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {generalInstructions && (
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong>General Instructions:</strong> {generalInstructions}
                </p>
              )}
            </div>
          )}

          {/* Mandatory Verification & Amendment Reason */}
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3">
            <label className="flex items-start gap-2.5 text-xs text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={doctorVerified}
                onChange={(e) => setDoctorVerified(e.target.checked)}
                className="mt-0.5 rounded border-[var(--border-primary)]"
              />
              <span>
                <strong>Doctor Verification:</strong> I confirm that all medication names, dosages, routes, frequencies, and clinical instructions have been clinically verified for {patientName}.
              </span>
            </label>

            {isPublishedEdit && (
              <div>
                <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-1">
                  Amendment Reason * (Recorded in Prescription Audit Trail)
                </label>
                <input
                  type="text"
                  required
                  value={amendmentReason}
                  onChange={(e) => setAmendmentReason(e.target.value)}
                  placeholder="Explain why this active/published prescription is being updated..."
                  className="w-full px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/5 text-xs text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-primary)]">
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setReviewStep((prev) => !prev);
              }}
              className="px-4 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              {reviewStep ? 'Back to Edit' : 'Review Complete Prescription'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : status === 'draft'
                    ? 'Save Prescription Draft'
                    : visibility === 'shared_with_patient'
                      ? 'Verify & Publish Prescription'
                      : 'Save Active Prescription'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
