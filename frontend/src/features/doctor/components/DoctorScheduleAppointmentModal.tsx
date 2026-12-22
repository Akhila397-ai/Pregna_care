import React, { useState } from 'react';
import type {
  Appointment,
  AppointmentType,
  ConsultationMode,
  DoctorScheduleAppointmentRequest,
  RescheduleAppointmentRequest,
} from '../types/doctor.types';

export interface PatientPregnancyContext {
  patientId: string;
  patientName: string;
  sharePregnancyDetails: boolean;
  pregnancyWeek?: number;
  pregnancyDay?: number;
  trimester?: number;
  lmpDate?: string;
  edd?: string;
}

interface DoctorScheduleAppointmentModalProps {
  patient?: PatientPregnancyContext | null;
  patientOptions?: PatientPregnancyContext[];
  doctorAvailability?: {
    days?: string[];
    startTime?: string;
    endTime?: string;
  };
  reschedulingAppointment?: Appointment | null;
  saving?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSchedule: (payload: DoctorScheduleAppointmentRequest) => Promise<void>;
  onReschedule: (
    appointmentId: string,
    payload: RescheduleAppointmentRequest
  ) => Promise<void>;
}

const DOCTOR_APPOINTMENT_TYPE_OPTIONS: Array<{
  value: AppointmentType;
  label: string;
}> = [
  { value: 'routine_antenatal_checkup', label: 'Routine Antenatal Checkup' },
  { value: 'pregnancy_follow_up', label: 'Pregnancy Follow-up' },
  { value: 'report_review', label: 'Report Review' },
  { value: 'test_result_consultation', label: 'Test Result Consultation' },
  { value: 'additional_monitoring', label: 'Additional Monitoring Visit' },
  { value: 'other', label: 'Other Consultation' },
];

const SUGGESTED_TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
  '04:30 PM',
  '05:30 PM',
];

const formatDisplayDate = (iso?: string): string => {
  if (!iso) return 'Not available';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getInformationalTimingNote = (week?: number): string => {
  if (week === undefined) {
    return 'Informational reference only: select any visit interval based on your clinical judgement and the patient’s individual needs.';
  }
  if (week < 28) {
    return 'Informational context (Weeks 0–27): visits are commonly spaced based on clinical findings; choose an earlier or later date freely based on symptoms and test results.';
  }
  if (week < 36) {
    return 'Informational context (Weeks 28–35): closer monitoring is often helpful depending on maternal and fetal progress; schedule per your clinical judgement.';
  }
  return 'Informational context (Week 36+): more frequent late-trimester assessments may be considered as clinically appropriate.';
};

export const DoctorScheduleAppointmentModal: React.FC<
  DoctorScheduleAppointmentModalProps
> = ({
  patient = null,
  patientOptions = [],
  doctorAvailability,
  reschedulingAppointment = null,
  saving = false,
  serverError = null,
  onClose,
  onSchedule,
  onReschedule,
}) => {
  const isReschedule = Boolean(reschedulingAppointment);
  const todayStr = new Date().toISOString().slice(0, 10);

  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    patient?.patientId || patientOptions[0]?.patientId || ''
  );
  const activePatient: PatientPregnancyContext =
    patient ||
    patientOptions.find((p) => p.patientId === selectedPatientId) || {
      patientId: reschedulingAppointment?.patientId || selectedPatientId,
      patientName: reschedulingAppointment?.patientName || 'Patient',
      sharePregnancyDetails:
        reschedulingAppointment?.patientPregnancyWeek !== undefined,
      pregnancyWeek: reschedulingAppointment?.patientPregnancyWeek,
      trimester: reschedulingAppointment?.patientTrimester,
    };

  const [appointmentType, setAppointmentType] = useState<AppointmentType>(
    reschedulingAppointment?.appointmentType || 'routine_antenatal_checkup'
  );
  const [appointmentDate, setAppointmentDate] = useState<string>(
    reschedulingAppointment?.appointmentDate
      ? new Date(reschedulingAppointment.appointmentDate).toISOString().slice(0, 10)
      : ''
  );
  const [timeSlot, setTimeSlot] = useState<string>(
    reschedulingAppointment?.timeSlot || '10:00 AM'
  );
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>(
    reschedulingAppointment?.consultationMode || 'in_person'
  );
  const [reason, setReason] = useState<string>(
    reschedulingAppointment?.reason || ''
  );
  const [followUpInstructions, setFollowUpInstructions] = useState<string>(
    reschedulingAppointment?.followUpInstructions || ''
  );
  const [recommendedTestsOrReports, setRecommendedTestsOrReports] =
    useState<string>(reschedulingAppointment?.recommendedTestsOrReports || '');
  const [recommendedNextVisitDate, setRecommendedNextVisitDate] =
    useState<string>(
      reschedulingAppointment?.recommendedNextVisitDate
        ? new Date(reschedulingAppointment.recommendedNextVisitDate)
            .toISOString()
            .slice(0, 10)
        : ''
    );
  const [additionalNotes, setAdditionalNotes] = useState<string>(
    reschedulingAppointment?.additionalNotes || ''
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!isReschedule && !activePatient.patientId) {
      setLocalError('Please select a primary care patient.');
      return;
    }
    if (!appointmentDate) {
      setLocalError('Please select an appointment date.');
      return;
    }
    if (!timeSlot.trim()) {
      setLocalError('Please enter or select an appointment time.');
      return;
    }

    if (isReschedule && reschedulingAppointment) {
      await onReschedule(reschedulingAppointment.id, {
        appointmentDate,
        timeSlot: timeSlot.trim(),
        consultationMode,
        reason: reason.trim() || undefined,
        followUpInstructions: followUpInstructions.trim() || undefined,
        recommendedTestsOrReports:
          recommendedTestsOrReports.trim() || undefined,
        additionalNotes: additionalNotes.trim() || undefined,
      });
      return;
    }

    await onSchedule({
      patientId: activePatient.patientId,
      appointmentDate,
      timeSlot: timeSlot.trim(),
      appointmentType,
      consultationMode,
      reason: reason.trim() || undefined,
      followUpInstructions: followUpInstructions.trim() || undefined,
      recommendedTestsOrReports: recommendedTestsOrReports.trim() || undefined,
      recommendedNextVisitDate: recommendedNextVisitDate || null,
      additionalNotes: additionalNotes.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-7 max-w-2xl w-full shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-primary)] pb-4">
          <div>
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              {isReschedule
                ? 'Reschedule Appointment'
                : 'Schedule Appointment / Follow-up'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Patient:{' '}
              <strong className="text-[var(--text-primary)]">
                {activePatient.patientName}
              </strong>
            </p>
            {doctorAvailability?.days && doctorAvailability.days.length > 0 && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                Clinic Hours: {doctorAvailability.days.join(', ')} •{' '}
                {doctorAvailability.startTime} – {doctorAvailability.endTime}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-[var(--text-secondary)] flex items-center justify-center text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Pregnancy-Aware Clinical Summary (Informational Only) */}
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Patient Gestational Context
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">
              Doctor judgement determines visit date
            </span>
          </div>
          {!patient && !isReschedule && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[var(--text-primary)]">
                Select Patient *
              </label>
              {patientOptions.length === 0 ? (
                <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
                  You need an accepted primary care patient before scheduling a doctor-initiated appointment.
                </p>
              ) : (
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)]"
                >
                  {patientOptions.map((opt) => (
                    <option key={opt.patientId} value={opt.patientId}>
                      {opt.patientName}
                      {opt.sharePregnancyDetails && opt.pregnancyWeek !== undefined
                        ? ` (Week ${opt.pregnancyWeek})`
                        : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {activePatient.sharePregnancyDetails ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">Gestational Age</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {activePatient.pregnancyWeek !== undefined
                    ? `${activePatient.pregnancyWeek}w${activePatient.pregnancyDay !== undefined ? ` ${activePatient.pregnancyDay}d` : ''}`
                    : 'Not set'}
                </span>
              </div>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">Trimester</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {activePatient.trimester ? `Trimester ${activePatient.trimester}` : 'Not set'}
                </span>
              </div>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">LMP</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {formatDisplayDate(activePatient.lmpDate)}
                </span>
              </div>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-2.5">
                <span className="block text-[10px] text-[var(--text-muted)]">EDD</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {formatDisplayDate(activePatient.edd)}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Pregnancy metrics are restricted by the patient&apos;s sharing preferences.
            </p>
          )}
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {getInformationalTimingNote(
              activePatient.sharePregnancyDetails ? activePatient.pregnancyWeek : undefined
            )}
          </p>
        </div>

        {(localError || serverError) && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {localError || serverError}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!isReschedule && (
              <div>
                <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                  Appointment Type *
                </label>
                <select
                  value={appointmentType}
                  onChange={(e) =>
                    setAppointmentType(e.target.value as AppointmentType)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                >
                  {DOCTOR_APPOINTMENT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Consultation Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 'in_person', label: 'In-Person Clinic' },
                    { value: 'online', label: 'Online Video' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setConsultationMode(mode.value)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      consultationMode === mode.value
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-[var(--bg-surface)] border-[var(--border-primary)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Appointment Date *
              </label>
              <input
                type="date"
                min={todayStr}
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Appointment Time *
              </label>
              <input
                type="text"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="e.g. 10:30 AM"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {SUGGESTED_TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      timeSlot === slot
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-[var(--bg-surface)] border-[var(--border-primary)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
              {isReschedule ? 'Reschedule / Visit Reason' : 'Reason for Appointment'}
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. 24-week routine checkup and blood pressure review"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
              Follow-up Instructions (Visible to Patient)
            </label>
            <textarea
              rows={2}
              value={followUpInstructions}
              onChange={(e) => setFollowUpInstructions(e.target.value)}
              placeholder="e.g. Fasting required for morning glucose check, continue prenatal vitamins..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Recommended Tests or Reports to Bring
              </label>
              <input
                type="text"
                value={recommendedTestsOrReports}
                onChange={(e) => setRecommendedTestsOrReports(e.target.value)}
                placeholder="e.g. Anomaly Scan, CBC & OGTT report"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
            </div>

            {!isReschedule && (
              <div>
                <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                  Recommended Next Follow-up Date (Optional)
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={recommendedNextVisitDate}
                  onChange={(e) => setRecommendedNextVisitDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
              Additional Clinical Notes (Doctor Reference Only)
            </label>
            <textarea
              rows={2}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Private clinical reminders for this appointment..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center gap-3 pt-2 border-t border-[var(--border-primary)]">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {saving
                ? 'Saving...'
                : isReschedule
                  ? 'Save Rescheduled Visit'
                  : 'Confirm & Schedule Visit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
