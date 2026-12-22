import React, { useState } from 'react';
import { z } from 'zod';
import { Appointment, ConsultationMode } from '@/features/doctor/types/doctor.types';
import { doctorApi } from '@/features/doctor/api/doctor.api';
import { getAuthErrorMessage } from '@/app/store/slices/auth.slice';

interface RescheduleAppointmentModalProps {
  appointment: Appointment;
  onClose: () => void;
  onSuccess: (updated: Appointment) => void;
}

const DEFAULT_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
  '04:30 PM',
  '05:30 PM',
];

const rescheduleFormSchema = z.object({
  appointmentDate: z.string().min(1, 'Please select a new appointment date.'),
  timeSlot: z.string().trim().min(1, 'Please select a new time slot.'),
  reason: z.string().trim().max(500, 'Reason cannot exceed 500 characters.').optional(),
});

const toInputDate = (isoDate: string): string => {
  try {
    return new Date(isoDate).toISOString().split('T')[0];
  } catch {
    return '';
  }
};

export const RescheduleAppointmentModal: React.FC<RescheduleAppointmentModalProps> = ({
  appointment,
  onClose,
  onSuccess,
}) => {
  const initialDate = toInputDate(appointment.appointmentDate);
  const [appointmentDate, setAppointmentDate] = useState<string>(initialDate);
  const [timeSlot, setTimeSlot] = useState<string>(appointment.timeSlot || '');
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>(
    appointment.consultationMode || 'in_person'
  );
  const [reason, setReason] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const todayStr = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const parsed = rescheduleFormSchema.safeParse({
      appointmentDate,
      timeSlot,
      reason: reason.trim() || undefined,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] || '');
        if (key && !errs[key]) errs[key] = issue.message;
      });
      setFieldErrors(errs);
      return;
    }

    if (
      appointmentDate === initialDate &&
      timeSlot.trim() === appointment.timeSlot &&
      consultationMode === (appointment.consultationMode || 'in_person')
    ) {
      setError('Please choose a different date, time slot, or consultation mode.');
      return;
    }

    try {
      setLoading(true);
      const response = await doctorApi.rescheduleAppointment(appointment.id, {
        appointmentDate,
        timeSlot: timeSlot.trim(),
        consultationMode,
        reason: reason.trim() || undefined,
      });

      if (response.success && response.data) {
        onSuccess(response.data);
      } else {
        setError(response.message || 'Unable to reschedule appointment. Please try again.');
      }
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(
          err,
          'This time slot may already be booked or unavailable. Please choose another time.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const slotOptions = Array.from(
    new Set(
      appointment.timeSlot && !DEFAULT_SLOTS.includes(appointment.timeSlot)
        ? [appointment.timeSlot, ...DEFAULT_SLOTS]
        : DEFAULT_SLOTS
    )
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reschedule-modal-title"
        className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-primary)] pb-4">
          <div>
            <h3
              id="reschedule-modal-title"
              className="text-base sm:text-lg font-black text-[var(--text-primary)]"
            >
              Reschedule Appointment
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              With <strong className="text-[var(--text-primary)]">{appointment.doctorName || 'Doctor'}</strong>
              {appointment.doctorSpecialization ? ` • ${appointment.doctorSpecialization}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reschedule dialog"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Current Schedule Summary */}
        <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-secondary)]">
          <span className="font-bold text-[var(--text-primary)]">Current schedule: </span>
          {new Date(appointment.appointmentDate).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}{' '}
          at <strong className="text-[var(--text-primary)]">{appointment.timeSlot}</strong>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* New Date */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              New Preferred Date <span className="text-rose-500">*</span>
            </span>
            <input
              type="date"
              min={todayStr}
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
            {fieldErrors.appointmentDate && (
              <p className="text-[11px] font-semibold text-rose-500">
                {fieldErrors.appointmentDate}
              </p>
            )}
          </label>

          {/* Time Slot */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[var(--text-primary)] block">
              New Preferred Time Slot <span className="text-rose-500">*</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {slotOptions.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    timeSlot === slot
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-primary)] hover:border-emerald-400'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
            {fieldErrors.timeSlot && (
              <p className="text-[11px] font-semibold text-rose-500">{fieldErrors.timeSlot}</p>
            )}
          </div>

          {/* Consultation Mode */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[var(--text-primary)] block">
              Consultation Mode
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['in_person', 'online'] as ConsultationMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setConsultationMode(mode)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    consultationMode === mode
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-emerald-400'
                  }`}
                >
                  {mode === 'in_person' ? 'In-Person Clinic Visit' : 'Online Consultation'}
                </button>
              ))}
            </div>
          </div>

          {/* Reschedule Reason */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Reason for Rescheduling (Optional)
            </span>
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Lab report delayed, work or travel schedule change..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-emerald-500 placeholder:text-[var(--text-muted)]"
            />
            {fieldErrors.reason && (
              <p className="text-[11px] font-semibold text-rose-500">{fieldErrors.reason}</p>
            )}
          </label>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-2.5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
            >
              Keep Current Time
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              {loading ? 'Rescheduling...' : 'Confirm Reschedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
