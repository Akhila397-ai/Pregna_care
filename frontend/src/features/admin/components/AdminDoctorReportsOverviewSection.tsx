import React, { useEffect } from 'react';
import { useAdmin } from '../hooks/useAdmin';

const ShieldIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const RefreshIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

const ChartIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 3v18h18" />
    <path d="M18 17V9" />
    <path d="M13 17V5" />
    <path d="M8 17v-3" />
  </svg>
);

const ClockIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const AlertIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const CheckIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const REASON_LABELS: Record<string, string> = {
  unprofessional_behavior: 'Unprofessional Behavior',
  missed_appointment: 'Missed Appointment',
  incorrect_prescription: 'Incorrect Prescription',
  billing_issue: 'Billing Issue',
  other: 'Other',
};

export const AdminDoctorReportsOverviewSection: React.FC = () => {
  const {
    doctorReportsOverview,
    doctorReportsOverviewLoading,
    doctorReportsOverviewError,
    getDoctorReportsOverview,
  } = useAdmin();

  useEffect(() => {
    void getDoctorReportsOverview().catch(() => undefined);
  }, [getDoctorReportsOverview]);

  const maxTrendCount = Math.max(
    1,
    ...(doctorReportsOverview?.trends.map((item) => item.count) ?? [0])
  );

  const totalReasonCount = Math.max(
    1,
    ...(doctorReportsOverview?.byReason.map((item) => item.count) ?? [0])
  );

  return (
    <section className="space-y-6">
      {/* Privacy & Data Minimization Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-5 py-4">
        <div className="flex items-start gap-3">
          <ShieldIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Aggregate Operational Overview
            </p>
            <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 mt-0.5">
              This view displays operational report counts and submission trends only. Patient-level report descriptions, clinical details, and medical files are strictly restricted.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void getDoctorReportsOverview().catch(() => undefined)}
          disabled={doctorReportsOverviewLoading}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white/80 dark:bg-slate-900/60 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-white dark:hover:bg-slate-900 transition disabled:opacity-50"
        >
          <RefreshIcon
            className={`w-3.5 h-3.5 ${doctorReportsOverviewLoading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {doctorReportsOverviewError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {doctorReportsOverviewError}
        </div>
      )}

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Reports',
            value: doctorReportsOverview?.totalReports ?? 0,
            icon: ChartIcon,
            tone: 'text-slate-900 dark:text-slate-100',
            iconTone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50',
          },
          {
            label: 'Pending (Submitted)',
            value: doctorReportsOverview?.submittedCount ?? 0,
            icon: ClockIcon,
            tone: 'text-amber-600 dark:text-amber-400',
            iconTone: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
          },
          {
            label: 'Under Investigation',
            value: doctorReportsOverview?.underInvestigationCount ?? 0,
            icon: AlertIcon,
            tone: 'text-sky-600 dark:text-sky-400',
            iconTone: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
          },
          {
            label: 'Resolved',
            value: doctorReportsOverview?.resolvedCount ?? 0,
            icon: CheckIcon,
            tone: 'text-emerald-600 dark:text-emerald-400',
            iconTone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {card.label}
                </p>
                <p className={`text-2xl font-bold mt-1 ${card.tone}`}>
                  {doctorReportsOverviewLoading && !doctorReportsOverview ? '—' : card.value}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.iconTone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Trends & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 30-Day Submission Trend */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                30-Day Report Submission Trend
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Daily aggregate count of submitted doctor issue reports (UTC)
              </p>
            </div>
          </div>

          {doctorReportsOverviewLoading && !doctorReportsOverview ? (
            <div className="h-52 flex items-center justify-center text-sm text-[var(--text-muted)]">
              Loading submission trends...
            </div>
          ) : !doctorReportsOverview || doctorReportsOverview.trends.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[var(--text-muted)]">
              No trend data available.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-48 flex items-end gap-1.5 pt-4 pb-1 border-b border-[var(--border-primary)]">
                {doctorReportsOverview.trends.map((point) => {
                  const heightPercent =
                    point.count > 0 ? Math.max(10, Math.round((point.count / maxTrendCount) * 100)) : 4;
                  return (
                    <div
                      key={point.dateKey}
                      className="flex-1 h-full flex flex-col justify-end items-center group relative"
                    >
                      <div
                        title={`${point.label}: ${point.count} report(s)`}
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full max-w-[14px] rounded-t-md transition-all ${
                          point.count > 0
                            ? 'bg-emerald-500 dark:bg-emerald-400 group-hover:bg-emerald-600'
                            : 'bg-[var(--bg-muted)]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>{doctorReportsOverview.trends[0]?.label}</span>
                <span>
                  {doctorReportsOverview.trends[Math.floor(doctorReportsOverview.trends.length / 2)]?.label}
                </span>
                <span>
                  {doctorReportsOverview.trends[doctorReportsOverview.trends.length - 1]?.label}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Breakdown by Reason */}
        <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Reports by Category
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Aggregate distribution across report categories
            </p>
          </div>

          {doctorReportsOverviewLoading && !doctorReportsOverview ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              Loading categories...
            </div>
          ) : !doctorReportsOverview || doctorReportsOverview.byReason.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              No reports recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {doctorReportsOverview.byReason.map((item) => {
                const widthPct = Math.max(6, Math.round((item.count / totalReasonCount) * 100));
                return (
                  <div key={item.reason} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">
                        {REASON_LABELS[item.reason] || item.reason}
                      </span>
                      <span className="font-bold text-[var(--text-secondary)]">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
