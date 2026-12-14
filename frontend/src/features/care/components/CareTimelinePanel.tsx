import React, { useCallback, useEffect, useState } from 'react';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { careApi } from '../api/care.api';
import type {
  CareTimelineCategoryFilter,
  CareTimelineEvent,
  CareTimelineLinkTarget,
  CareTimelineQuery,
  CareTimelineResponse,
} from '../types/care.types';

interface CareTimelinePanelProps {
  mode: 'patient' | 'doctor';
  patientId?: string;
  patientName?: string;
  onNavigateTarget?: (
    linkTarget: CareTimelineLinkTarget,
    event: CareTimelineEvent
  ) => void;
}

const CATEGORY_TABS: Array<{
  key: CareTimelineCategoryFilter;
  label: string;
  icon: string;
}> = [
  { key: 'all', label: 'All Events', icon: '🗓️' },
  { key: 'appointments', label: 'Appointments', icon: '📅' },
  { key: 'consultations', label: 'Consultations', icon: '🩺' },
  { key: 'tests', label: 'Tests & Scans', icon: '🧪' },
  { key: 'medical_reports', label: 'Medical Reports', icon: '📄' },
  { key: 'prescriptions', label: 'Prescriptions', icon: '💊' },
  { key: 'relationships', label: 'Primary Care', icon: '🤝' },
  { key: 'pregnancy_milestones', label: 'Milestones', icon: '🤰' },
];

const getEventMeta = (
  evt: CareTimelineEvent
): {
  icon: string;
  label: string;
  dotClass: string;
  badgeClass: string;
} => {
  switch (evt.eventType) {
    case 'relationship_established':
    case 'relationship_ended':
    case 'relationship_changed':
      return {
        icon: '🤝',
        label: 'Primary Care',
        dotClass: 'bg-emerald-500',
        badgeClass:
          'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
      };
    case 'appointment_booked':
    case 'appointment_confirmed':
    case 'appointment_completed':
    case 'appointment_cancelled':
    case 'appointment_rescheduled':
      return {
        icon: '📅',
        label:
          evt.eventType === 'appointment_cancelled'
            ? 'Cancelled Visit'
            : evt.eventType === 'appointment_rescheduled'
              ? 'Rescheduled'
              : evt.isUpcoming
                ? 'Upcoming Visit'
                : 'Appointment',
        dotClass: evt.isUpcoming
          ? 'bg-sky-500 ring-sky-500/20'
          : evt.eventType === 'appointment_cancelled'
            ? 'bg-rose-500'
            : 'bg-sky-600',
        badgeClass:
          evt.eventType === 'appointment_cancelled'
            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
            : 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
      };
    case 'consultation_completed':
    case 'follow_up_recommended':
    case 'follow_up_scheduled':
      return {
        icon: evt.eventType === 'consultation_completed' ? '🩺' : '🔁',
        label:
          evt.eventType === 'consultation_completed'
            ? 'Consultation'
            : 'Follow-Up',
        dotClass: 'bg-indigo-500',
        badgeClass:
          'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
      };
    case 'test_requested':
    case 'report_reviewed':
    case 'feedback_shared':
      return {
        icon: evt.eventType === 'feedback_shared' ? '💬' : '🧪',
        label:
          evt.eventType === 'feedback_shared'
            ? 'Doctor Feedback'
            : evt.eventType === 'report_reviewed'
              ? 'Report Review'
              : 'Test / Scan Order',
        dotClass: 'bg-amber-500',
        badgeClass:
          'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
      };
    case 'report_uploaded':
      return {
        icon: '📄',
        label: 'Medical Report',
        dotClass: 'bg-teal-500',
        badgeClass:
          'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20',
      };
    case 'prescription_created':
    case 'prescription_updated':
    case 'prescription_discontinued':
      return {
        icon: '💊',
        label:
          evt.eventType === 'prescription_discontinued'
            ? 'Rx Discontinued'
            : 'Prescription',
        dotClass:
          evt.eventType === 'prescription_discontinued'
            ? 'bg-rose-500'
            : 'bg-violet-500',
        badgeClass:
          evt.eventType === 'prescription_discontinued'
            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
            : 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
      };
    case 'pregnancy_milestone':
    default:
      return {
        icon: '🤰',
        label: evt.isUpcoming ? 'Upcoming Milestone' : 'Pregnancy Milestone',
        dotClass: evt.isUpcoming ? 'bg-pink-400' : 'bg-pink-500',
        badgeClass:
          'bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/20',
      };
  }
};

const getLinkLabel = (target?: CareTimelineLinkTarget): string => {
  switch (target) {
    case 'appointments':
      return 'Open Appointments →';
    case 'consultations':
      return 'Open Consultations →';
    case 'tests':
      return 'View Tests & Scans →';
    case 'records':
      return 'Open Medical Records →';
    case 'prescriptions':
      return 'View Prescriptions →';
    case 'doctors':
      return 'View Care Team →';
    case 'pregnancy':
      return 'Pregnancy Tracker →';
    default:
      return 'Open →';
  }
};

const formatDateTime = (iso?: string): string => {
  if (!iso) return 'Not available';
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

const formatDateShort = (iso?: string): string => {
  if (!iso) return 'Not specified';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const CareTimelinePanel: React.FC<CareTimelinePanelProps> = ({
  mode,
  patientId,
  patientName,
  onNavigateTarget,
}) => {
  const [category, setCategory] = useState<CareTimelineCategoryFilter>('all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<CareTimelineResponse | null>(null);
  const [items, setItems] = useState<CareTimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchTimeline = useCallback(
    async (targetPage: number, append: boolean) => {
      if (mode === 'doctor' && !patientId) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      const query: CareTimelineQuery = {
        category,
        sort,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page: targetPage,
        limit: 12,
      };

      try {
        const res =
          mode === 'patient'
            ? await careApi.getPatientCareTimeline(query)
            : await careApi.getDoctorPatientCareTimeline(patientId!, query);

        setData(res);
        setItems((prev) =>
          append ? [...prev, ...res.items] : res.items
        );
      } catch (err: unknown) {
        const msg =
          (err as AppAxiosError).userFriendlyMessage ||
          'Unable to load pregnancy care timeline.';
        setError(msg);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [mode, patientId, category, sort, startDate, endDate]
  );

  useEffect(() => {
    setPage(1);
    void fetchTimeline(1, false);
  }, [fetchTimeline]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    void fetchTimeline(nextPage, true);
  };

  const pregnancySummary = data?.pregnancySummary;
  const counts = data?.countsByCategory;

  return (
    <div className="space-y-5">
      {/* Pregnancy Progress Strip */}
      {pregnancySummary?.shared ? (
        <section className="rounded-3xl border border-emerald-500/25 bg-[var(--bg-card)] p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Pregnancy Progress
              </p>
              <h2 className="text-lg sm:text-xl font-black text-[var(--text-primary)]">
                {pregnancySummary.formattedAge || 'Gestational Dating'} · Trimester{' '}
                {pregnancySummary.trimester}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                LMP: <strong>{formatDateShort(pregnancySummary.lmpDate)}</strong>
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                EDD:{' '}
                <strong>{formatDateShort(pregnancySummary.estimatedDueDate)}</strong>
              </span>
              {pregnancySummary.babySize && (
                <span className="px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-700 dark:text-pink-300">
                  {pregnancySummary.babySize}
                </span>
              )}
            </div>
          </div>

          {typeof pregnancySummary.progressPercent === 'number' && (
            <div className="space-y-1">
              <div className="w-full h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${pregnancySummary.progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                <span>Week 0</span>
                <span>
                  {pregnancySummary.progressPercent}% of 40-week term
                  {typeof pregnancySummary.daysRemaining === 'number'
                    ? ` · ${pregnancySummary.daysRemaining} days remaining`
                    : ''}
                </span>
                <span>Week 40</span>
              </div>
            </div>
          )}
        </section>
      ) : (
        data && (
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-3 text-xs text-[var(--text-secondary)]">
            {mode === 'doctor'
              ? `Pregnancy milestones are unavailable (${patientName || 'this patient'} has not shared pregnancy dating or configured an LMP date).`
              : 'Configure your Last Menstrual Period (LMP) in Pregnancy Tracking to include calculated gestational milestones in your care timeline.'}
          </div>
        )
      )}

      {/* Filters & Controls */}
      <section className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((tab) => {
            const count = counts ? counts[tab.key] : undefined;
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategory(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {typeof count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-primary)]/60 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-semibold text-[var(--text-muted)]">
              From
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
            <label className="text-[11px] font-semibold text-[var(--text-muted)]">
              To
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
            {(startDate || endDate || category !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setStartDate('');
                  setEndDate('');
                }}
                className="px-2.5 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Order:
            </span>
            <select
              value={sort}
              aria-label="Sort timeline"
              onChange={(e) =>
                setSort(e.target.value as 'newest' | 'oldest')
              }
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300 font-semibold">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchTimeline(1, false)}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Timeline Content */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-primary)] bg-[var(--bg-card)] p-10 text-center space-y-2">
          <h3 className="text-sm font-black text-[var(--text-primary)]">
            No timeline events found
          </h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            No persisted care records match the selected category or date range yet.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 sm:p-6 space-y-5">
          <ol className="relative border-s-2 border-[var(--border-primary)] space-y-5 ms-3">
            {items.map((evt) => {
              const meta = getEventMeta(evt);
              const isExpanded = expandedId === evt.id;
              const hasDetails = Boolean(evt.details && evt.details.length > 0);

              return (
                <li key={evt.id} className="ms-6">
                  <span
                    className={`absolute -start-2 mt-2 w-3.5 h-3.5 rounded-full ring-4 ring-[var(--bg-card)] ${meta.dotClass}`}
                  />
                  <div
                    className={`rounded-2xl border p-4 space-y-2 transition ${
                      evt.isUpcoming
                        ? 'border-sky-500/40 bg-sky-500/5'
                        : 'border-[var(--border-primary)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${meta.badgeClass}`}
                        >
                          <span>{meta.icon}</span>
                          <span>{meta.label}</span>
                        </span>
                        {evt.isUpcoming && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-sky-600 text-white">
                            Upcoming
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {evt.title}
                        </h3>
                      </div>

                      <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0">
                        {formatDateTime(evt.timestamp)}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {evt.description}
                    </p>

                    {isExpanded && hasDetails && (
                      <dl className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        {evt.details!.map((d, idx) => (
                          <div key={idx}>
                            <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                              {d.label}
                            </dt>
                            <dd className="text-[var(--text-primary)] mt-0.5 whitespace-pre-wrap">
                              {d.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-primary)]/50 text-[11px]">
                      <div className="flex flex-wrap items-center gap-3 text-[var(--text-muted)]">
                        <span className="capitalize font-medium">
                          Status: {evt.status.replace(/_/g, ' ')}
                        </span>
                        {evt.doctorName && (
                          <span>
                            Doctor: <strong className="text-[var(--text-secondary)]">{evt.doctorName}</strong>
                            {evt.doctorSpecialization
                              ? ` (${evt.doctorSpecialization})`
                              : ''}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {hasDetails && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId((prev) =>
                                prev === evt.id ? null : evt.id
                              )
                            }
                            className="px-2.5 py-1 rounded-lg border border-[var(--border-primary)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            {isExpanded ? 'Hide Details' : 'More Details'}
                          </button>
                        )}
                        {evt.linkTarget && onNavigateTarget && (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateTarget(evt.linkTarget!, evt)
                            }
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[11px] font-bold hover:bg-emerald-600/20 cursor-pointer"
                          >
                            {getLinkLabel(evt.linkTarget)}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {data && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-primary)] text-xs text-[var(--text-muted)]">
              <span>
                Showing {items.length} of {data.pagination.total} event
                {data.pagination.total === 1 ? '' : 's'}
              </span>
              {data.pagination.hasNextPage && (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {loadingMore ? 'Loading more...' : 'Load Earlier Events'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
