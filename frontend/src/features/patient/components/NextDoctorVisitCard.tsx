import React from 'react';
import type { Appointment } from '@/features/doctor/types/doctor.types';

interface NextDoctorVisitCardProps {
  appointments: Appointment[];
  loading?: boolean;
  onViewAppointments?: () => void;
  onRequestAppointment?: () => void;
}

const getStatusBadge = (status: Appointment['status']) => {
  switch (status) {
    case 'pending':
      return {
        label: 'Pending Confirmation',
        className:
          'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
      };
    case 'rescheduled':
      return {
        label: 'Rescheduled',
        className:
          'bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-300 border-violet-300 dark:border-violet-800',
      };
    case 'confirmed':
    case 'scheduled':
      return {
        label: 'Confirmed',
        className:
          'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      };
    default:
      return {
        label: status.replace(/_/g, ' '),
        className:
          'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
      };
  }
};

const formatVisitDate = (iso?: string | null): string => {
  if (!iso) return 'Not scheduled';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return String(iso);
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const NextDoctorVisitCard: React.FC<NextDoctorVisitCardProps> = ({
  appointments,
  loading = false,
  onViewAppointments,
  onRequestAppointment,
}) => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const upcomingConfirmed = appointments
    .filter(
      (a) =>
        (a.status === 'confirmed' ||
          a.status === 'rescheduled' ||
          a.status === 'scheduled') &&
        new Date(a.appointmentDate).getTime() >= startOfToday.getTime()
    )
    .sort(
      (a, b) =>
        new Date(a.appointmentDate).getTime() -
        new Date(b.appointmentDate).getTime()
    );

  const pendingRequests = appointments
    .filter(
      (a) =>
        a.status === 'pending' &&
        new Date(a.appointmentDate).getTime() >= startOfToday.getTime()
    )
    .sort(
      (a, b) =>
        new Date(a.appointmentDate).getTime() -
        new Date(b.appointmentDate).getTime()
    );

  const nextVisit = upcomingConfirmed[0] ?? pendingRequests[0] ?? null;

  const latestRecommendedNextDate = appointments
    .filter((a) => Boolean(a.recommendedNextVisitDate))
    .sort(
      (a, b) =>
        new Date(b.appointmentDate).getTime() -
        new Date(a.appointmentDate).getTime()
    )[0];

  if (loading) {
    return (
      <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-6 animate-pulse space-y-3">
        <div className="h-4 w-44 rounded bg-[var(--bg-muted)]" />
        <div className="h-6 w-72 rounded bg-[var(--bg-muted)]" />
      </div>
    );
  }

  return (
    <section className="rounded-3xl border-2 border-sky-500/25 bg-gradient-to-br from-sky-500/10 via-[var(--bg-card)] to-emerald-500/5 p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Your Next Doctor Visit
          </span>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-primary)] mt-0.5">
            {nextVisit
              ? `${formatVisitDate(nextVisit.appointmentDate)} · ${nextVisit.timeSlot}`
              : latestRecommendedNextDate?.recommendedNextVisitDate
                ? `Recommended Follow-up: ${formatVisitDate(latestRecommendedNextDate.recommendedNextVisitDate)}`
                : 'No upcoming visit scheduled yet'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {nextVisit && (
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${getStatusBadge(nextVisit.status).className}`}
            >
              {getStatusBadge(nextVisit.status).label}
            </span>
          )}
          {onRequestAppointment && (
            <button
              type="button"
              onClick={onRequestAppointment}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
            >
              + Request Appointment
            </button>
          )}
          {onViewAppointments && (
            <button
              type="button"
              onClick={onViewAppointments}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-sky-400 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
            >
              View Appointments →
            </button>
          )}
        </div>
      </div>

      {nextVisit ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-3.5 space-y-1.5">
            <p className="font-bold text-[var(--text-primary)]">
              {nextVisit.doctorName || 'Attending Doctor'}
              {nextVisit.doctorSpecialization ? ` · ${nextVisit.doctorSpecialization}` : ''}
            </p>
            <p className="text-[var(--text-secondary)] capitalize">
              {(nextVisit.appointmentType || 'consultation').replace(/_/g, ' ')} ·{' '}
              {nextVisit.consultationMode === 'online'
                ? 'Online Consultation'
                : nextVisit.doctorClinicName || 'In-Person Clinic'}
            </p>
            {nextVisit.reason && (
              <p className="text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Reason:</strong> {nextVisit.reason}
              </p>
            )}
            {nextVisit.recommendedNextVisitDate && (
              <p className="text-sky-600 dark:text-sky-400 font-semibold">
                Doctor recommended follow-up date:{' '}
                {formatVisitDate(nextVisit.recommendedNextVisitDate)}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-3.5 space-y-1.5">
            {nextVisit.followUpInstructions ? (
              <p className="text-[var(--text-secondary)]">
                <strong className="text-emerald-600 dark:text-emerald-400">
                  Doctor Instructions:{' '}
                </strong>
                {nextVisit.followUpInstructions}
              </p>
            ) : (
              <p className="text-[var(--text-muted)]">
                {nextVisit.status === 'pending'
                  ? 'Your appointment request is awaiting confirmation from your doctor.'
                  : 'Follow any clinic preparation instructions shared by your doctor.'}
              </p>
            )}
            {nextVisit.recommendedTestsOrReports && (
              <p className="text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">
                  Bring Tests / Reports:{' '}
                </strong>
                {nextVisit.recommendedTestsOrReports}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-[var(--text-secondary)]">
          Essential appointment scheduling and doctor follow-up details are always available for every PregnaCare patient — no Pregnancy Planner subscription required.
        </p>
      )}
    </section>
  );
};
