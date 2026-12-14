import React, { useState } from 'react';
import type { Appointment, CareVisibility } from '@/features/doctor/types/doctor.types';
import type {
  ConsultationNote,
  ConsultationRecordStatus,
  ConsultationType,
  CreateConsultationNotePayload,
  UpdateConsultationNotePayload,
} from '../types/care.types';

interface DoctorConsultationModalProps {
  patientId: string;
  patientName: string;
  pregnancyWeek?: number | null;
  trimester?: number | null;
  appointments: Appointment[];
  editingConsultation?: ConsultationNote | null;
  initialAppointmentId?: string;
  saving?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSave: (
    payload: CreateConsultationNotePayload | UpdateConsultationNotePayload,
    consultationId?: string
  ) => Promise<void>;
}

const todayYmd = () => new Date().toISOString().slice(0, 10);

const CONSULTATION_TYPE_OPTIONS: Array<{
  value: ConsultationType;
  label: string;
}> = [
  { value: 'routine_antenatal', label: 'Routine Antenatal Checkup' },
  { value: 'follow_up', label: 'Pregnancy Follow-up' },
  { value: 'report_review', label: 'Report Review Consultation' },
  { value: 'urgent', label: 'Urgent Clinical Review' },
  { value: 'other', label: 'Other Consultation' },
];

export const DoctorConsultationModal: React.FC<
  DoctorConsultationModalProps
> = ({
  patientId,
  patientName,
  pregnancyWeek,
  trimester,
  appointments,
  editingConsultation,
  initialAppointmentId = '',
  saving = false,
  serverError = null,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(editingConsultation);
  const isFinalizedEdit = editingConsultation?.status === 'finalized';

  const [consultationDate, setConsultationDate] = useState(
    editingConsultation?.consultationDate?.slice(0, 10) || todayYmd()
  );
  const [consultationType, setConsultationType] = useState<ConsultationType>(
    editingConsultation?.consultationType || 'routine_antenatal'
  );
  const [appointmentId, setAppointmentId] = useState(
    editingConsultation?.appointmentId || initialAppointmentId || ''
  );
  const [weekValue, setWeekValue] = useState<string>(
    editingConsultation?.pregnancyWeek !== undefined
      ? String(editingConsultation.pregnancyWeek)
      : pregnancyWeek !== undefined && pregnancyWeek !== null
        ? String(pregnancyWeek)
        : ''
  );
  const [trimesterValue, setTrimesterValue] = useState<string>(
    editingConsultation?.trimester !== undefined
      ? String(editingConsultation.trimester)
      : trimester !== undefined && trimester !== null
        ? String(trimester)
        : ''
  );

  const [chiefComplaints, setChiefComplaints] = useState(
    editingConsultation?.chiefComplaints || ''
  );
  const [symptomsOrConcerns, setSymptomsOrConcerns] = useState(
    editingConsultation?.symptomsOrConcerns || ''
  );
  const [relevantMedicalHistory, setRelevantMedicalHistory] = useState(
    editingConsultation?.relevantMedicalHistory || ''
  );
  const [summary, setSummary] = useState(editingConsultation?.summary || '');
  const [clinicalObservations, setClinicalObservations] = useState(
    editingConsultation?.clinicalObservations || ''
  );
  const [examinationFindings, setExaminationFindings] = useState(
    editingConsultation?.examinationFindings || ''
  );
  const [assessment, setAssessment] = useState(
    editingConsultation?.assessment || ''
  );
  const [diagnosis, setDiagnosis] = useState(
    editingConsultation?.diagnosis || ''
  );
  const [treatmentPlan, setTreatmentPlan] = useState(
    editingConsultation?.treatmentPlan || ''
  );
  const [recommendations, setRecommendations] = useState(
    editingConsultation?.recommendations || ''
  );
  const [patientInstructions, setPatientInstructions] = useState(
    editingConsultation?.patientInstructions || ''
  );
  const [additionalInstructions, setAdditionalInstructions] = useState(
    editingConsultation?.additionalInstructions || ''
  );
  const [followUpRecommended, setFollowUpRecommended] = useState(
    Boolean(editingConsultation?.followUpRecommended)
  );
  const [followUpTimeframe, setFollowUpTimeframe] = useState(
    editingConsultation?.followUpTimeframe || ''
  );
  const [additionalTestsRequired, setAdditionalTestsRequired] = useState(
    Boolean(editingConsultation?.additionalTestsRequired)
  );
  const [privateNotes, setPrivateNotes] = useState(
    editingConsultation?.privateNotes || ''
  );

  const [status, setStatus] = useState<ConsultationRecordStatus>(
    editingConsultation?.status || 'finalized'
  );
  const [visibility, setVisibility] = useState<CareVisibility>(
    editingConsultation?.visibility || 'private'
  );
  const [amendmentReason, setAmendmentReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!summary.trim()) {
      setValidationError('Consultation summary is required.');
      return;
    }
    if (isFinalizedEdit && !amendmentReason.trim()) {
      setValidationError(
        'Please record an amendment reason when modifying a finalized consultation record.'
      );
      return;
    }

    const parsedWeek = weekValue.trim() ? Number(weekValue) : undefined;
    const parsedTri = trimesterValue.trim()
      ? Number(trimesterValue)
      : undefined;

    if (isEditing && editingConsultation) {
      const updatePayload: UpdateConsultationNotePayload = {
        appointmentId: appointmentId || null,
        consultationDate,
        consultationType,
        pregnancyWeek: parsedWeek ?? null,
        trimester: parsedTri ?? null,
        chiefComplaints: chiefComplaints.trim() || null,
        summary: summary.trim(),
        symptomsOrConcerns: symptomsOrConcerns.trim() || null,
        relevantMedicalHistory: relevantMedicalHistory.trim() || null,
        clinicalObservations: clinicalObservations.trim() || null,
        examinationFindings: examinationFindings.trim() || null,
        assessment: assessment.trim() || null,
        diagnosis: diagnosis.trim() || null,
        treatmentPlan: treatmentPlan.trim() || null,
        recommendations: recommendations.trim() || null,
        patientInstructions: patientInstructions.trim() || null,
        additionalInstructions: additionalInstructions.trim() || null,
        followUpRecommended,
        followUpTimeframe: followUpTimeframe.trim() || null,
        additionalTestsRequired,
        privateNotes: privateNotes.trim() || null,
        status: visibility === 'shared_with_patient' ? 'finalized' : status,
        visibility,
        amendmentReason: amendmentReason.trim() || undefined,
      };
      await onSave(updatePayload, editingConsultation.id);
      return;
    }

    const createPayload: CreateConsultationNotePayload = {
      patientId,
      appointmentId: appointmentId || undefined,
      consultationDate,
      consultationType,
      pregnancyWeek: parsedWeek,
      trimester: parsedTri,
      chiefComplaints: chiefComplaints.trim() || undefined,
      summary: summary.trim(),
      symptomsOrConcerns: symptomsOrConcerns.trim() || undefined,
      relevantMedicalHistory: relevantMedicalHistory.trim() || undefined,
      clinicalObservations: clinicalObservations.trim() || undefined,
      examinationFindings: examinationFindings.trim() || undefined,
      assessment: assessment.trim() || undefined,
      diagnosis: diagnosis.trim() || undefined,
      treatmentPlan: treatmentPlan.trim() || undefined,
      recommendations: recommendations.trim() || undefined,
      patientInstructions: patientInstructions.trim() || undefined,
      additionalInstructions: additionalInstructions.trim() || undefined,
      followUpRecommended,
      followUpTimeframe: followUpTimeframe.trim() || undefined,
      additionalTestsRequired,
      privateNotes: privateNotes.trim() || undefined,
      status: visibility === 'shared_with_patient' ? 'finalized' : status,
      visibility,
    };

    await onSave(createPayload);
  };

  const displayError = validationError || serverError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border-primary)]">
          <div>
            <h3 className="text-lg font-black text-[var(--text-primary)]">
              {isEditing
                ? isFinalizedEdit
                  ? 'Amend Consultation Record'
                  : 'Edit Consultation Draft'
                : 'New Patient Consultation'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Patient: <strong>{patientName}</strong>
              {pregnancyWeek ? ` · Week ${pregnancyWeek}` : ''}
              {trimester ? ` · Trimester ${trimester}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close consultation modal"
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

          {/* Section 1: Patient & Visit Context */}
          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              1. Patient & Visit Context
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Consultation Date *
                </label>
                <input
                  type="date"
                  required
                  value={consultationDate}
                  onChange={(e) => setConsultationDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Consultation Type
                </label>
                <select
                  value={consultationType}
                  onChange={(e) =>
                    setConsultationType(e.target.value as ConsultationType)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                >
                  {CONSULTATION_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Pregnancy Week
                </label>
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={weekValue}
                  onChange={(e) => setWeekValue(e.target.value)}
                  placeholder="e.g., 24"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Trimester
                </label>
                <select
                  value={trimesterValue}
                  onChange={(e) => setTrimesterValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                >
                  <option value="">Not specified</option>
                  <option value="1">Trimester 1</option>
                  <option value="2">Trimester 2</option>
                  <option value="3">Trimester 3</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                Associated Appointment (Optional)
              </label>
              <select
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
              >
                <option value="">Standalone consultation (no linked appointment)</option>
                {appointments.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.appointmentDate.slice(0, 10)} · {apt.timeSlot} ({apt.status})
                    {apt.reason ? ` — ${apt.reason}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Section 2: Clinical Assessment */}
          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              2. Clinical Information & Findings
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Chief Complaints
                </label>
                <textarea
                  rows={2}
                  value={chiefComplaints}
                  onChange={(e) => setChiefComplaints(e.target.value)}
                  placeholder="Primary reason for consultation..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Patient-Reported Symptoms
                </label>
                <textarea
                  rows={2}
                  value={symptomsOrConcerns}
                  onChange={(e) => setSymptomsOrConcerns(e.target.value)}
                  placeholder="Symptoms or concerns reported during visit..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                Relevant Medical History
              </label>
              <textarea
                rows={2}
                value={relevantMedicalHistory}
                onChange={(e) => setRelevantMedicalHistory(e.target.value)}
                placeholder="Pertinent obstetric, surgical, allergy, or comorbidity history..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                Consultation Summary *
              </label>
              <textarea
                rows={3}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Concise clinical consultation summary..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Clinical Observations
                </label>
                <textarea
                  rows={2}
                  value={clinicalObservations}
                  onChange={(e) => setClinicalObservations(e.target.value)}
                  placeholder="Vitals, general condition, fetal wellbeing notes..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Examination Findings
                </label>
                <textarea
                  rows={2}
                  value={examinationFindings}
                  onChange={(e) => setExaminationFindings(e.target.value)}
                  placeholder="Physical / abdominal / systemic examination findings..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Clinical Assessment
                </label>
                <textarea
                  rows={2}
                  value={assessment}
                  onChange={(e) => setAssessment(e.target.value)}
                  placeholder="Doctor clinical evaluation & impression..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Diagnosis (If Applicable)
                </label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g., Mild gestational iron deficiency anemia"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-1">
                Private Doctor Notes (Confidential — Never Shown to Patient)
              </label>
              <textarea
                rows={2}
                value={privateNotes}
                onChange={(e) => setPrivateNotes(e.target.value)}
                placeholder="Internal doctor differential thoughts or monitoring reminders..."
                className="w-full px-3 py-2 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-[var(--text-primary)]"
              />
            </div>
          </section>

          {/* Section 3: Care Plan */}
          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              3. Treatment Plan & Recommendations
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Treatment Plan
                </label>
                <textarea
                  rows={2}
                  value={treatmentPlan}
                  onChange={(e) => setTreatmentPlan(e.target.value)}
                  placeholder="Ongoing management & clinical care plan..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Recommendations
                </label>
                <textarea
                  rows={2}
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  placeholder="Nutrition, rest, hydration, home monitoring guidance..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Patient Instructions
                </label>
                <textarea
                  rows={2}
                  value={patientInstructions}
                  onChange={(e) => setPatientInstructions(e.target.value)}
                  placeholder="Clear day-to-day instructions for the patient..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Additional Instructions / Warning Signs
                </label>
                <textarea
                  rows={2}
                  value={additionalInstructions}
                  onChange={(e) => setAdditionalInstructions(e.target.value)}
                  placeholder="When to seek urgent evaluation or clinic contact..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={followUpRecommended}
                  onChange={(e) => setFollowUpRecommended(e.target.checked)}
                  className="rounded border-[var(--border-primary)]"
                />
                Follow-up Consultation Recommended
              </label>

              {followUpRecommended && (
                <input
                  type="text"
                  value={followUpTimeframe}
                  onChange={(e) => setFollowUpTimeframe(e.target.value)}
                  placeholder="Recommended timeframe (e.g., After 2 weeks)"
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] min-w-[240px]"
                />
              )}

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={additionalTestsRequired}
                  onChange={(e) => setAdditionalTestsRequired(e.target.checked)}
                  className="rounded border-[var(--border-primary)]"
                />
                Additional Tests / Scans Required
              </label>
            </div>
          </section>

          {/* Section 4: Record Status, Visibility & Amendment Audit */}
          <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              4. Record Status & Patient Sharing
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Clinical Record Status
                </label>
                <select
                  value={
                    visibility === 'shared_with_patient' ? 'finalized' : status
                  }
                  disabled={visibility === 'shared_with_patient'}
                  onChange={(e) =>
                    setStatus(e.target.value as ConsultationRecordStatus)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] disabled:opacity-70"
                >
                  <option value="draft">Draft (Editable without amendment log)</option>
                  <option value="finalized">Finalized Clinical Record</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                  Patient Visibility
                </label>
                <select
                  value={visibility}
                  onChange={(e) => {
                    const val = e.target.value as CareVisibility;
                    setVisibility(val);
                    if (val === 'shared_with_patient') {
                      setStatus('finalized');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                >
                  <option value="private">Private (Doctor Chart Only)</option>
                  <option value="shared_with_patient">
                    Share Patient-Visible Summary with Patient
                  </option>
                </select>
              </div>
            </div>

            {isFinalizedEdit && (
              <div>
                <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-1">
                  Amendment Reason * (Required for Finalized Record Audit Trail)
                </label>
                <input
                  type="text"
                  required
                  value={amendmentReason}
                  onChange={(e) => setAmendmentReason(e.target.value)}
                  placeholder="Describe why this finalized consultation record is being amended..."
                  className="w-full px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/5 text-xs text-[var(--text-primary)]"
                />
              </div>
            )}
          </section>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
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
                : isEditing
                  ? isFinalizedEdit
                    ? 'Record Amendment'
                    : 'Save Changes'
                  : visibility === 'shared_with_patient'
                    ? 'Save & Share Consultation'
                    : 'Save Consultation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
