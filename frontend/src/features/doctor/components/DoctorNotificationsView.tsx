import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  notificationApi,
  type InAppNotification,
} from '@/features/notifications/api/notification.api';
import { getAuthErrorMessage } from '@/app/store/slices/auth.slice';
import type { DoctorNavTab } from './DoctorSidebar';

interface DoctorNotificationsViewProps {
  onUnreadCountChange: (count: number) => void;
  onNavigateTab: (tab: DoctorNavTab) => void;
  onBackToDashboard: () => void;
}

const getNotificationTypeMeta = (
  type: InAppNotification['type']
): { badge: string; toneClass: string; actionLabel: string } => {
  switch (type) {
    case 'TEST_REPORT_SUBMITTED':
      return {
        badge: 'Report Submitted',
        toneClass:
          'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
        actionLabel: 'Review Report',
      };
    case 'PRIMARY_DOCTOR_REQUEST':
      return {
        badge: 'Primary Doctor Request',
        toneClass:
          'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
        actionLabel: 'Review Request',
      };
    case 'APPOINTMENT_SCHEDULED':
    case 'APPOINTMENT_UPDATED':
      return {
        badge: 'Appointment Update',
        toneClass:
          'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
        actionLabel: 'View Appointments',
      };
    default:
      return {
        badge: 'Clinical Update',
        toneClass:
          'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)]',
        actionLabel: 'Open',
      };
  }
};

const formatTimestamp = (iso: string): string => {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const DoctorNotificationsView: React.FC<DoctorNotificationsViewProps> = ({
  onUnreadCountChange,
  onNavigateTab,
  onBackToDashboard,
}) => {
  const navigate = useNavigate();
  const [items, setItems] = useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState<boolean>(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationApi.getMyNotifications();
      const fetchedItems = data.items || [];
      const count = data.unreadCount ?? fetchedItems.filter((n) => !n.isRead).length;
      setItems(fetchedItems);
      setUnreadCount(count);
      onUnreadCountChange(count);
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(err, 'Unable to load persisted notifications.')
      );
    } finally {
      setLoading(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleMarkAsRead = async (notificationId: string): Promise<void> => {
    setMarkingId(notificationId);
    setError(null);
    try {
      const updated = await notificationApi.markAsRead(notificationId);
      setItems((prev) => {
        const next = prev.map((item) =>
          item.id === notificationId ? updated : item
        );
        const nextUnread = next.filter((n) => !n.isRead).length;
        setUnreadCount(nextUnread);
        onUnreadCountChange(nextUnread);
        return next;
      });
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(err, 'Unable to mark notification as read.')
      );
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllAsRead = async (): Promise<void> => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    setError(null);
    try {
      await notificationApi.markAllAsRead();
      await loadNotifications();
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(err, 'Unable to mark all notifications as read.')
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpenNotification = async (item: InAppNotification) => {
    if (!item.isRead) {
      try {
        const updated = await notificationApi.markAsRead(item.id);
        setItems((prev) => {
          const next = prev.map((n) => (n.id === item.id ? updated : n));
          const nextUnread = next.filter((n) => !n.isRead).length;
          setUnreadCount(nextUnread);
          onUnreadCountChange(nextUnread);
          return next;
        });
      } catch {
        // Proceed with navigation even if background read update fails
      }
    }

    if (item.type === 'PRIMARY_DOCTOR_REQUEST') {
      onNavigateTab('primary_requests');
      return;
    }

    if (item.type === 'TEST_REPORT_SUBMITTED') {
      if (item.metadata?.patientId) {
        navigate(`/doctor/patients/${item.metadata.patientId}`, {
          state: { activeTab: 'tests' },
        });
        return;
      }
      onNavigateTab('tests');
      return;
    }

    if (
      item.type === 'APPOINTMENT_SCHEDULED' ||
      item.type === 'APPOINTMENT_UPDATED'
    ) {
      if (item.url && item.url.startsWith('/doctor/patients/')) {
        navigate(item.url);
        return;
      }
      onNavigateTab('appointments');
      return;
    }

    if (item.metadata?.patientId) {
      navigate(`/doctor/patients/${item.metadata.patientId}`);
      return;
    }

    if (item.url && item.url.startsWith('/doctor/')) {
      navigate(item.url);
      return;
    }

    onNavigateTab('dashboard');
  };

  const visibleItems = useMemo(() => {
    if (filterMode === 'unread') {
      return items.filter((item) => !item.isRead);
    }
    return items;
  }, [items, filterMode]);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-black text-[var(--text-primary)]">
              Notification Center
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                unreadCount > 0
                  ? 'bg-rose-500 text-white'
                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-primary)]'
              }`}
            >
              {unreadCount} Unread
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Real-time clinical alerts for patient test uploads, appointment updates,
            and primary doctor requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadNotifications()}
            className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer disabled:opacity-50"
          >
            Refresh
          </button>
          <button
            type="button"
            disabled={markingAll || unreadCount === 0}
            onClick={() => void handleMarkAllAsRead()}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
          >
            {markingAll ? 'Marking All...' : 'Mark All Read'}
          </button>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline px-2 py-1 cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
            filterMode === 'all'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-emerald-400'
          }`}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('unread')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
            filterMode === 'unread'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-emerald-400'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadNotifications()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] animate-pulse space-y-2"
            >
              <div className="h-4 w-48 bg-[var(--bg-muted)] rounded" />
              <div className="h-3 w-full bg-[var(--bg-muted)] rounded" />
            </div>
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center space-y-2">
          <p className="text-sm font-black text-[var(--text-primary)]">
            {filterMode === 'unread'
              ? 'You are all caught up'
              : 'No notifications yet'}
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {filterMode === 'unread'
              ? 'Every notification in your inbox has been marked as read.'
              : 'Submitted lab reports, appointment bookings, reschedules, and primary doctor requests will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const meta = getNotificationTypeMeta(item.type);
            return (
              <div
                key={item.id}
                className={`p-5 rounded-3xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  item.isRead
                    ? 'bg-[var(--bg-card)] border-[var(--border-primary)] opacity-85'
                    : 'bg-[var(--bg-card)] border-emerald-400/60 shadow-2xs ring-1 ring-emerald-500/10'
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${meta.toneClass}`}
                    >
                      {meta.badge}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.isRead
                          ? 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {item.isRead ? 'Read' : 'Unread'}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatTimestamp(item.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.message}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleOpenNotification(item)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {meta.actionLabel} →
                  </button>
                  {item.metadata?.patientId &&
                    item.type !== 'TEST_REPORT_SUBMITTED' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!item.isRead) {
                            void handleMarkAsRead(item.id);
                          }
                          navigate(`/doctor/patients/${item.metadata?.patientId}`);
                        }}
                        className="px-3 py-2 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer"
                      >
                        Patient Chart
                      </button>
                    )}
                  {!item.isRead && (
                    <button
                      type="button"
                      disabled={markingId === item.id}
                      onClick={() => void handleMarkAsRead(item.id)}
                      className="px-3 py-2 rounded-xl border border-[var(--border-primary)] hover:bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] disabled:opacity-50 transition cursor-pointer"
                    >
                      {markingId === item.id ? 'Saving...' : 'Mark Read'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
