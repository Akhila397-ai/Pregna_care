import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFriendlyErrorMessage, notify } from '@/shared/utils/notify';
import { doctorApi } from '@/features/doctor/api/doctor.api';
import type { Appointment } from '@/features/doctor/types/doctor.types';
import { notificationApi } from '@/features/notifications/api/notification.api';
import type { InAppNotification } from '@/features/notifications/api/notification.api';

interface PatientNotificationsViewProps {
  onViewAppointments: () => void;
}

interface ClinicalAlertItem {
  id: string;
  title: string;
  message: string;
  date: string;
  badge: string;
  tone: 'emerald' | 'amber' | 'sky' | 'rose';
}

const formatDate = (iso: string): string => {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const PatientNotificationsView: React.FC<
  PatientNotificationsViewProps
> = ({ onViewAppointments }) => {
  const navigate = useNavigate();
  const [persistedNotifications, setPersistedNotifications] = useState<
    InAppNotification[]
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [notifRes, aptRes] = await Promise.allSettled([
        notificationApi.getMyNotifications(),
        doctorApi.getPatientAppointments(),
      ]);

      if (notifRes.status === 'fulfilled') {
        setPersistedNotifications(notifRes.value.items || []);
        setUnreadCount(notifRes.value.unreadCount || 0);
      }
      if (aptRes.status === 'fulfilled') {
        setAppointments(aptRes.value.data || []);
      }

      if (notifRes.status === 'rejected' && aptRes.status === 'rejected') {
        setError('Unable to load appointment and care updates.');
      }
    } catch {
      setError('Unable to load appointment and care updates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      const updated = await notificationApi.markAsRead(notificationId);
      setPersistedNotifications((prev) =>
        prev.map((item) => (item.id === notificationId ? updated : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err: unknown) {
      notify.error(
        getFriendlyErrorMessage(err, 'Unable to mark notification as read.')
      );
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await notificationApi.markAllAsRead();
      setPersistedNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
      notify.success('All notifications marked as read.');
    } catch (err: unknown) {
      notify.error(
        getFriendlyErrorMessage(err, 'Unable to mark all notifications as read.')
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const getPersistedMeta = (
    item: InAppNotification
  ): { badge: string; tone: ClinicalAlertItem['tone']; actionLabel: string } => {
    switch (item.type) {
      case 'REPORT_REVIEWED':
        return {
          badge: 'Report Reviewed',
          tone: 'emerald',
          actionLabel: 'View Review',
        };
      case 'ADDITIONAL_INFO_REQUIRED':
        return {
          badge: 'Action Required',
          tone: 'amber',
          actionLabel: 'Upload Report',
        };
      case 'TEST_REQUESTED':
        return {
          badge: 'New Test Order',
          tone: 'sky',
          actionLabel: 'View Test',
        };
      case 'APPOINTMENT_SCHEDULED':
      case 'APPOINTMENT_UPDATED':
        return {
          badge: 'Appointment Update',
          tone: 'emerald',
          actionLabel: 'View Visit',
        };
      case 'CONSULTATION_SHARED':
        return {
          badge: 'Consultation Summary',
          tone: 'sky',
          actionLabel: 'View Consultation',
        };
      case 'PRESCRIPTION_SHARED':
        return {
          badge: 'New Prescription',
          tone: 'emerald',
          actionLabel: 'View Prescription',
        };
      default:
        return {
          badge: 'Care Update',
          tone: 'sky',
          actionLabel: 'Open',
        };
    }
  };

  const alerts: ClinicalAlertItem[] = appointments.map((apt) => {
    const docLabel = apt.doctorName || 'Your doctor';
    const dateLabel = `${formatDate(apt.appointmentDate)} · ${apt.timeSlot}`;

    if (apt.status === 'pending') {
      return {
        id: apt.id,
        title: `Appointment Request Pending (${dateLabel})`,
        message: `${docLabel} will review your request${apt.reason ? ` regarding "${apt.reason}"` : ''}.`,
        date: apt.createdAt || apt.appointmentDate,
        badge: 'Pending Confirmation',
        tone: 'amber',
      };
    }

    if (apt.status === 'rescheduled') {
      return {
        id: apt.id,
        title: `Visit Rescheduled to ${dateLabel}`,
        message: `${docLabel} updated your visit timing.${apt.followUpInstructions ? ` Instructions: ${apt.followUpInstructions}` : ''}`,
        date: apt.rescheduledAt || apt.appointmentDate,
        badge: 'Rescheduled',
        tone: 'sky',
      };
    }

    if (apt.status === 'rejected') {
      return {
        id: apt.id,
        title: `Appointment Request Declined (${dateLabel})`,
        message:
          apt.rejectionReason ||
          `${docLabel} could not confirm this slot. Please request another time.`,
        date: apt.respondedAt || apt.appointmentDate,
        badge: 'Declined',
        tone: 'rose',
      };
    }

    if (apt.status === 'cancelled') {
      return {
        id: apt.id,
        title: `Appointment Cancelled (${dateLabel})`,
        message: apt.cancelReason || `Appointment with ${docLabel} was cancelled.`,
        date: apt.createdAt || apt.appointmentDate,
        badge: 'Cancelled',
        tone: 'rose',
      };
    }

    if (apt.status === 'completed') {
      return {
        id: apt.id,
        title: `Consultation Completed (${dateLabel})`,
        message:
          apt.consultationNotes ||
          `Completed visit with ${docLabel}.${apt.recommendedNextVisitDate ? ` Recommended next visit: ${formatDate(apt.recommendedNextVisitDate)}.` : ''}`,
        date: apt.completedAt || apt.appointmentDate,
        badge: 'Completed',
        tone: 'emerald',
      };
    }

    return {
      id: apt.id,
      title: `${apt.initiatedBy === 'doctor' ? 'Doctor Scheduled Visit' : 'Confirmed Appointment'} (${dateLabel})`,
      message: `${docLabel}${apt.followUpInstructions ? ` · Instructions: ${apt.followUpInstructions}` : ''}${apt.recommendedTestsOrReports ? ` · Bring: ${apt.recommendedTestsOrReports}` : ''}`,
      date: apt.respondedAt || apt.createdAt || apt.appointmentDate,
      badge: 'Confirmed',
      tone: 'emerald',
    };
  });

  const toneStyle: Record<ClinicalAlertItem['tone'], string> = {
    emerald:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    amber:
      'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
    sky: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
    rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
  };

  const hasAnyUpdates =
    persistedNotifications.length > 0 || alerts.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)]">
              Appointment & Care Updates
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Persisted care notifications covering test requests, report reviews, additional info requests, and doctor-scheduled appointments — available free for all patients, even without browser push permissions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={() => void handleMarkAllAsRead()}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer disabled:opacity-50"
            >
              {markingAll ? 'Marking...' : 'Mark All Read'}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/dashboard/tests-scans')}
            className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
          >
            Tests & Scans
          </button>
          <button
            type="button"
            onClick={onViewAppointments}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
          >
            Go to My Appointments
          </button>
        </div>
      </div>

      {loading && (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 font-semibold">
          {error}
        </div>
      )}

      {!loading && !error && !hasAnyUpdates && (
        <div className="p-10 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center space-y-2">
          <h3 className="text-sm font-black text-[var(--text-primary)]">
            No care or appointment updates yet
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            When your doctor reviews a medical report, requests additional tests, or schedules a follow-up visit, updates will appear right here.
          </p>
        </div>
      )}

      {!loading && !error && persistedNotifications.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            Clinical Care Notifications ({persistedNotifications.length})
          </h2>
          {persistedNotifications.map((item) => {
            const meta = getPersistedMeta(item);
            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                  item.isRead
                    ? 'bg-[var(--bg-card)] border-[var(--border-primary)]'
                    : 'bg-emerald-500/5 border-emerald-500/35'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${toneStyle[meta.tone]}`}
                    >
                      {meta.badge}
                    </span>
                    {!item.isRead && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                        New
                      </span>
                    )}
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.message}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => void handleMarkAsRead(item.id)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.isRead) void handleMarkAsRead(item.id);
                      if (item.url && item.url.startsWith('/dashboard')) {
                        navigate(item.url);
                      } else if (
                        item.type === 'APPOINTMENT_SCHEDULED' ||
                        item.type === 'APPOINTMENT_UPDATED'
                      ) {
                        onViewAppointments();
                      } else {
                        navigate('/dashboard/tests-scans');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white cursor-pointer"
                  >
                    {meta.actionLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && !error && alerts.length > 0 && (
        <div className="space-y-3">
          {persistedNotifications.length > 0 && (
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] pt-2">
              Appointment Status Timeline ({alerts.length})
            </h2>
          )}
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${toneStyle[alert.tone]}`}
                  >
                    {alert.badge}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {formatDate(alert.date)}
                  </span>
                </div>
                <h3 className="text-sm font-black text-[var(--text-primary)]">
                  {alert.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {alert.message}
                </p>
              </div>
              <button
                type="button"
                onClick={onViewAppointments}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] shrink-0 cursor-pointer"
              >
                View Visit
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
