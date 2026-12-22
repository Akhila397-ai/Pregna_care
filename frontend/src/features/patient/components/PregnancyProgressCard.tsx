import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PregnancyDetailsResponse } from '@/features/auth/types/auth.types';
import {
  Appointment,
  PatientPrimaryDoctorStatus,
} from '@/features/doctor/types/doctor.types';
import { scheduleApi } from '@/features/schedule/api/schedule.api';
import type { ScheduleItem } from '@/features/schedule/types/schedule.types';
import { useSubscription } from '@/features/subscription/hooks/useSubscription';
import { getAuthErrorMessage } from '@/app/store/slices/auth.slice';

interface PregnancyProgressCardProps {
  pregnancyData: PregnancyDetailsResponse | null;
  appointments?: Appointment[];
  loadingAppointments?: boolean;
  primaryDoctorStatus?: PatientPrimaryDoctorStatus | null;
  onOpenLmpModal: () => void;
}

interface TrimesterHighlight {
  icon: string;
  title: string;
  detail: string;
}

const getTrimesterHighlights = (trimester: number, weeks: number): TrimesterHighlight[] => {
  if (trimester === 1) {
    return [
      {
        icon: '🌱',
        title: `Week ${weeks} Early Foundation`,
        detail:
          'Major organs, neural pathways, and early facial features continue forming during the first trimester.',
      },
      {
        icon: '💊',
        title: 'Folic Acid & Hydration',
        detail:
          'Consistent prenatal vitamins, folate intake, and frequent small meals support early development.',
      },
      {
        icon: '🩺',
        title: 'Initial Antenatal Checkups',
        detail:
          'Discuss dating ultrasound and baseline blood screening recommendations with your OB-GYN.',
      },
    ];
  }

  if (trimester === 2) {
    return [
      {
        icon: '✨',
        title: `Week ${weeks} Active Growth`,
        detail:
          'Bones continue hardening and coordinated limb movements become stronger across the second trimester.',
      },
      {
        icon: '👂',
        title: 'Sensory Maturation',
        detail:
          'Hearing pathways and sleep-wake rhythms develop steadily as baby puts on healthy weight.',
      },
      {
        icon: '🩺',
        title: 'Mid-Trimester Screening',
        detail:
          'Follow your care team guidance on anomaly scans and routine glucose/iron checkups.',
      },
    ];
  }

  return [
    {
      icon: '❤️',
      title: `Week ${weeks} Final Maturation`,
      detail:
        'Lungs, brain connections, and subcutaneous fat stores mature rapidly ahead of delivery.',
    },
    {
      icon: '📝',
      title: 'Movement & Comfort Tracking',
      detail:
        'Notice regular fetal movement patterns and contact your doctor promptly if movements slow down.',
    },
    {
      icon: '🏥',
      title: 'Birth & Follow-Up Readiness',
      detail:
        'More frequent antenatal visits help monitor blood pressure, baby position, and hospital preparation.',
    },
  ];
};

const getTodayIsoLocal = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const PregnancyProgressCard: React.FC<PregnancyProgressCardProps> = ({
  pregnancyData,
  appointments = [],
  loadingAppointments = false,
  primaryDoctorStatus,
  onOpenLmpModal,
}) => {
  const navigate = useNavigate();
  const { isPremium, statusLoaded } = useSubscription();

  const [activeSection, setActiveSection] = useState<
    'overview' | 'baby' | 'appointments' | 'reminders'
  >('overview');

  const [todayTasks, setTodayTasks] = useState<ScheduleItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState<boolean>(false);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const fetchTodayTasks = useCallback(async () => {
    if (!isPremium) {
      setTodayTasks([]);
      return;
    }
    setTasksLoading(true);
    setTasksError(null);
    try {
      const items = await scheduleApi.getItems(getTodayIsoLocal());
      setTodayTasks(items);
    } catch (err: unknown) {
      setTasksError(getAuthErrorMessage(err, 'Unable to load today’s planner reminders.'));
    } finally {
      setTasksLoading(false);
    }
  }, [isPremium]);

  useEffect(() => {
    if (activeSection === 'reminders' && statusLoaded && isPremium) {
      void fetchTodayTasks();
    }
  }, [activeSection, statusLoaded, isPremium, fetchTodayTasks]);

  const handleToggleTask = async (id: string) => {
    setTogglingId(id);
    setTasksError(null);
    try {
      const updated = await scheduleApi.toggleItem(id);
      setTodayTasks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err: unknown) {
      setTasksError(getAuthErrorMessage(err, 'Unable to update task completion.'));
    } finally {
      setTogglingId(null);
    }
  };

  const upcomingAppointments = useMemo(() => {
    return appointments
      .filter(
        (apt) =>
          apt.status === 'pending' ||
          apt.status === 'confirmed' ||
          apt.status === 'scheduled' ||
          apt.status === 'rescheduled'
      )
      .sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime()
      );
  }, [appointments]);

  const weeks = pregnancyData?.weeks ?? 0;
  const trimester = pregnancyData?.trimester ?? 1;
  const babySize = pregnancyData?.babySize ?? '';
  const formattedAge = pregnancyData?.formattedAge ?? '';
  const daysRemaining = pregnancyData?.daysRemaining ?? 0;
  const progressPercent =
    pregnancyData?.progressPercent ?? Math.min(100, Math.round((weeks / 40) * 100));

  const dueDateFormatted = pregnancyData?.estimatedDueDate
    ? new Date(pregnancyData.estimatedDueDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  const lmpFormatted = pregnancyData?.lmpDate
    ? new Date(pregnancyData.lmpDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '';

  const highlights = getTrimesterHighlights(trimester, weeks);

  return (
    <div className="space-y-6">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            ← Back to Home
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-1 flex items-center gap-2">
            Your Pregnancy Journey 💛
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
            Track your gestational progress, appointments, and prenatal guidance.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenLmpModal}
          className="px-3.5 py-2 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-rose-400 text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer self-start sm:self-auto shadow-xs"
        >
          📅 {pregnancyData ? 'Update LMP Date' : 'Set LMP Date'}
        </button>
      </div>

      {/* ── Main Pregnancy Card (or Setup Prompt if LMP missing) ── */}
      {!pregnancyData ? (
        <div className="bg-[var(--bg-card)] border-2 border-dashed border-rose-300 dark:border-rose-900 rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center text-2xl mx-auto">
            🤰
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              Add Your Last Menstrual Period (LMP) Date
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Enter your LMP date so PregnaCare can calculate your exact gestational week, trimester, and estimated due date.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLmpModal}
            className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
          >
            Set LMP Date Now
          </button>
        </div>
      ) : (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  Trimester {trimester} of 3
                </span>
                {lmpFormatted && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-primary)] text-[var(--text-secondary)] text-xs font-medium">
                    <span className="font-bold text-[var(--text-primary)]">LMP:</span>{' '}
                    {lmpFormatted}
                  </span>
                )}
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[var(--text-primary)]">
                {formattedAge}
              </h2>

              <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-medium">
                Estimated Due Date: <strong>{dueDateFormatted}</strong> • {daysRemaining} Days to go
              </p>

              <div className="max-w-md w-full pt-2">
                <div className="w-full h-2.5 bg-[var(--bg-muted)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-semibold text-[var(--text-muted)] mt-1">
                  <span>Month 1</span>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">
                    {progressPercent}% Completed
                  </span>
                  <span>Month 9</span>
                </div>
              </div>
            </div>

            {babySize && (
              <div className="p-5 rounded-3xl bg-rose-50/50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex items-center gap-4 shrink-0 shadow-xs">
                <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center text-4xl shadow-inner">
                  🥑
                </div>
                <div>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
                    Baby Size Comparison
                  </span>
                  <h3 className="text-lg font-black text-[var(--text-primary)]">
                    Size of a {babySize}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Week {weeks} Growth Milestone
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Main Action Cards (Progressive Disclosure) ───── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveSection('baby')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeSection === 'baby'
              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-300 ring-2 ring-rose-400/30'
              : 'bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] hover:border-rose-300'
          }`}
        >
          <span className="text-2xl mb-2 block">👶</span>
          <span className="font-bold text-xs sm:text-sm block">Baby Development</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">
            {pregnancyData ? `Week ${weeks} guidance` : 'Trimester overview'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('appointments')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeSection === 'appointments'
              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-300 ring-2 ring-rose-400/30'
              : 'bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] hover:border-rose-300'
          }`}
        >
          <span className="text-2xl mb-2 block">📅</span>
          <span className="font-bold text-xs sm:text-sm block">Appointments</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">
            {upcomingAppointments.length} upcoming
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('reminders')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeSection === 'reminders'
              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-300 ring-2 ring-rose-400/30'
              : 'bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)] hover:border-rose-300'
          }`}
        >
          <span className="text-2xl mb-2 block">🔔</span>
          <span className="font-bold text-xs sm:text-sm block">Daily Planner</span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">
            {isPremium ? "Today's tasks" : 'Planner & alerts'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/dashboard/explore')}
          className="p-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-left hover:border-rose-400 transition cursor-pointer flex flex-col justify-between"
        >
          <span className="text-2xl mb-2 block">📚</span>
          <span className="font-bold text-xs sm:text-sm text-[var(--text-primary)] block">
            Learn
          </span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">
            Pregnancy articles
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/dashboard/doctors')}
          className="p-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-left hover:border-rose-400 transition cursor-pointer flex flex-col justify-between col-span-2 sm:col-span-1"
        >
          <span className="text-2xl mb-2 block">👩‍⚕️</span>
          <span className="font-bold text-xs sm:text-sm text-[var(--text-primary)] block">
            {primaryDoctorStatus?.hasPrimaryDoctor ? 'Primary Doctor' : 'Find a Doctor'}
          </span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">
            {primaryDoctorStatus?.primaryDoctor?.fullName || 'OB-GYN specialists'}
          </span>
        </button>
      </div>

      {/* ── Active Sub-Section: Baby Development ─────────── */}
      {activeSection === 'baby' && (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 shadow-xs space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span>👶</span>
              {pregnancyData
                ? `Trimester ${trimester} • Week ${weeks} Highlights`
                : 'General Prenatal Guidance'}
            </h3>
            <button
              type="button"
              onClick={() => navigate('/dashboard/care-journey')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline self-start sm:self-auto cursor-pointer"
            >
              View Care Journey →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1"
              >
                <span className="text-lg block">{item.icon}</span>
                <strong className="text-[var(--text-primary)] block">{item.title}</strong>
                <p className="text-[var(--text-secondary)]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Active Sub-Section: Live Upcoming Appointments ─ */}
      {activeSection === 'appointments' && (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 shadow-xs space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span>📅</span> Upcoming Prenatal Care
            </h3>
            <button
              type="button"
              onClick={() => navigate('/dashboard/appointments')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Manage Appointments →
            </button>
          </div>

          {loadingAppointments ? (
            <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-secondary)]">
              Loading your upcoming appointments...
            </div>
          ) : upcomingAppointments.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <strong className="text-sm text-[var(--text-primary)] block">
                  No upcoming consultations scheduled
                </strong>
                <p className="text-xs text-[var(--text-secondary)]">
                  {primaryDoctorStatus?.hasPrimaryDoctor
                    ? 'Request your next checkup or view doctor-scheduled follow-ups anytime.'
                    : 'Connect with a verified OB-GYN doctor to book or schedule antenatal visits.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    primaryDoctorStatus?.hasPrimaryDoctor
                      ? '/dashboard/appointments'
                      : '/dashboard/doctors'
                  )
                }
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer shrink-0 self-start sm:self-auto"
              >
                {primaryDoctorStatus?.hasPrimaryDoctor ? 'Go to Appointments' : 'Find a Doctor'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingAppointments.slice(0, 3).map((apt) => (
                <div
                  key={apt.id}
                  className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center text-lg shrink-0">
                      👩‍⚕️
                    </div>
                    <div>
                      <strong className="text-[var(--text-primary)] text-sm block">
                        {(apt.appointmentType || 'Prenatal Consultation').replace(/_/g, ' ')}
                      </strong>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {apt.doctorName || 'Doctor'}
                        {apt.doctorSpecialization ? ` • ${apt.doctorSpecialization}` : ''}
                      </span>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {new Date(apt.appointmentDate).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}{' '}
                        • {apt.timeSlot}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold capitalize">
                      {apt.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard/appointments')}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition cursor-pointer"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Active Sub-Section: Persisted Today's Planner ── */}
      {activeSection === 'reminders' && (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 shadow-xs space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span>🔔</span> Today&apos;s Daily Reminders
            </h3>
            {isPremium && (
              <button
                type="button"
                onClick={() => navigate('/dashboard/schedule')}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Open Full Planner →
              </button>
            )}
          </div>

          {!isPremium ? (
            <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <strong className="text-sm text-[var(--text-primary)] block">
                  Custom Daily Habits &amp; Planner Reminders
                </strong>
                <p className="text-xs text-[var(--text-secondary)]">
                  Upgrade to Pregnancy Planner Premium for custom daily checklists and push reminders. Doctor appointments and prescribed tests &amp; scans remain free for all patients.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/appointments')}
                  className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  Appointments
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/subscription')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  View Plans
                </button>
              </div>
            </div>
          ) : tasksLoading ? (
            <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-secondary)]">
              Loading your schedule reminders for today...
            </div>
          ) : tasksError ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
              <span>{tasksError}</span>
              <button
                type="button"
                onClick={() => void fetchTodayTasks()}
                className="px-3 py-1 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : todayTasks.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <strong className="text-sm text-[var(--text-primary)] block">
                  No tasks scheduled for today
                </strong>
                <p className="text-xs text-[var(--text-secondary)]">
                  Add vitamins, hydration, or antenatal prep tasks in your Pregnancy Planner.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/dashboard/schedule')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0 self-start sm:self-auto"
              >
                Add Reminder
              </button>
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {todayTasks.map((task) => (
                <label
                  key={task.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] cursor-pointer hover:border-rose-300 transition"
                >
                  <div>
                    <span
                      className={`font-semibold block ${
                        task.isCompleted
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] capitalize">
                      {task.category.replace(/_/g, ' ')}
                      {task.time ? ` • ${task.time}` : ''}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={task.isCompleted}
                    disabled={togglingId === task.id}
                    onChange={() => void handleToggleTask(task.id)}
                    className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
