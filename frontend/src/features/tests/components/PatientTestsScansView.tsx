import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { testRecordApi } from '../api/testRecord.api';
import { useTestRecords } from '../hooks/useTestRecords';
import type {
  TestBucket,
  TestRecord,
  TestSortOrder,
  TestStatus,
  TestType,
} from '../types/testRecord.types';
import {
  TEST_STATUS_OPTIONS,
  TEST_TYPE_OPTIONS,
  formatReportSize,
  formatTestDate,
  formatTestTime,
  getTestStatusMeta,
  getTestTypeLabel,
} from '../utils/testRecord.utils';
import { TestReportPreviewModal } from './TestReportPreviewModal';

const BUCKET_TABS: { value: TestBucket; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming Tests' },
  { value: 'completed', label: 'Completed & Results' },
  { value: 'all', label: 'All History' },
];

const controlClass =
  'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500';

export const PatientTestsScansView: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    pagination,
    summary,
    filters,
    loading,
    error,
    loadTests,
    updateFilters,
    clearFilters,
    clearMessages,
  } = useTestRecords();

  const [previewTest, setPreviewTest] = useState<TestRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    void loadTests(filters);
  }, [filters, loadTests]);

  const hasActiveFilters = Boolean(
    filters.testType ||
      filters.status ||
      filters.startDate ||
      filters.endDate ||
      filters.sort !== 'newest'
  );

  const handleDownload = async (test: TestRecord) => {
    setDownloadError(null);
    setDownloadingId(test.id);
    try {
      const { blob } = await testRecordApi.fetchReportBlob(
        test.id,
        'attachment'
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download =
        test.report?.originalFileName || test.report?.fileName || 'test-report';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const msg =
        (err as AppAxiosError).userFriendlyMessage ||
        'Unable to download the report right now.';
      setDownloadError(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  const summaryCards = [
    {
      label: 'Total Prescribed',
      value: summary.total,
      accent: 'text-emerald-600 dark:text-emerald-400',
      icon: '🧪',
    },
    {
      label: 'Upcoming Tests',
      value: summary.upcoming,
      accent: 'text-sky-600 dark:text-sky-400',
      icon: '📅',
    },
    {
      label: 'Completed Tests',
      value: summary.completed + summary.resultsAvailable,
      accent: 'text-violet-600 dark:text-violet-400',
      icon: '✅',
    },
    {
      label: 'Results Available',
      value: summary.resultsAvailable,
      accent: 'text-amber-600 dark:text-amber-400',
      icon: '📄',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-2">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)]">
            Tests &amp; Scans
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            View doctor-prescribed lab tests, prenatal scans, preparation instructions, and verified results.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/dashboard/records')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-emerald-400 cursor-pointer self-start sm:self-auto"
        >
          <span>📁</span> My Personal Uploads
        </button>
      </div>

      {/* Info Banner separating doctor-verified tests from patient uploads */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
        <span className="font-bold">Doctor-Verified Tests &amp; Reminders:</span> Tests scheduled by your doctor automatically appear in your{' '}
        <button
          type="button"
          onClick={() => navigate('/dashboard/schedule')}
          className="font-bold underline cursor-pointer"
        >
          Pregnancy Planner
        </button>{' '}
        with reminders enabled. To upload your own personal copies, use{' '}
        <button
          type="button"
          onClick={() => navigate('/dashboard/records')}
          className="font-bold underline cursor-pointer"
        >
          Medical Records
        </button>
        .
      </div>

      {(downloadError || error) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <span>{downloadError || error}</span>
          <button
            type="button"
            onClick={() => {
              setDownloadError(null);
              clearMessages();
            }}
            aria-label="Dismiss error"
            className="cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {card.label}
              </p>
              <span aria-hidden="true">{card.icon}</span>
            </div>
            <p className={`mt-2 text-2xl font-black ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </section>

      {/* Bucket Tabs */}
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter tests by view"
      >
        {BUCKET_TABS.map((tab) => {
          const active = filters.bucket === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                updateFilters({ bucket: tab.value, status: '', page: 1 })
              }
              className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-emerald-400'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filters & List */}
      <section className="space-y-4 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              Test Type
            </label>
            <select
              value={filters.testType ?? ''}
              onChange={(e) =>
                updateFilters({
                  testType: e.target.value as TestType | '',
                  page: 1,
                })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="">All types</option>
              {TEST_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              Status
            </label>
            <select
              value={filters.status ?? ''}
              onChange={(e) =>
                updateFilters({
                  status: e.target.value as TestStatus | '',
                  page: 1,
                })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="">All statuses</option>
              {TEST_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              From Date
            </label>
            <input
              type="date"
              value={filters.startDate ?? ''}
              max={filters.endDate || undefined}
              onChange={(e) =>
                updateFilters({ startDate: e.target.value, page: 1 })
              }
              className={`w-full ${controlClass}`}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              To Date
            </label>
            <input
              type="date"
              value={filters.endDate ?? ''}
              min={filters.startDate || undefined}
              onChange={(e) =>
                updateFilters({ endDate: e.target.value, page: 1 })
              }
              className={`w-full ${controlClass}`}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              Sort Order
            </label>
            <select
              value={filters.sort}
              onChange={(e) =>
                updateFilters({
                  sort: e.target.value as TestSortOrder,
                  page: 1,
                })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/30 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}

        {loading && items.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--text-muted)]">
            Loading your tests and scans...
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-12 px-4 text-center space-y-2">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {hasActiveFilters
                ? 'No tests or scans match your filters'
                : filters.bucket === 'upcoming'
                  ? 'No upcoming tests scheduled'
                  : 'No tests or scans recorded yet'}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Tests, prenatal scans, and lab instructions ordered by your doctor will appear here.
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {items.map((test) => {
              const statusMeta = getTestStatusMeta(test.status);
              const isDownloading = downloadingId === test.id;

              return (
                <li
                  key={test.id}
                  className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[var(--text-primary)]">
                          {test.testName}
                        </h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {getTestTypeLabel(test.testType)}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badge}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                          Doctor Verified
                        </span>
                      </div>

                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        📅 {formatTestDate(test.testDate)} · 🕒{' '}
                        {formatTestTime(test.testTime)} · 🏥 {test.hospitalName}
                        {test.doctorName ? ` · Dr. ${test.doctorName}` : ''}
                      </p>

                      {test.status === 'scheduled' && test.reminder.enabled && (
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          🔔 Reminder scheduled for {formatTestTime(test.reminder.reminderTime)} on {formatTestDate(test.testDate)}
                        </p>
                      )}
                    </div>

                    {test.hasReport && test.report && (
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewTest(test)}
                          className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-emerald-400 cursor-pointer"
                        >
                          View Report
                        </button>
                        <button
                          type="button"
                          disabled={isDownloading}
                          onClick={() => void handleDownload(test)}
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                          {isDownloading
                            ? 'Downloading...'
                            : `Download (${formatReportSize(test.report.fileSize)})`}
                        </button>
                      </div>
                    )}
                  </div>

                  {test.description && (
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {test.description}
                    </p>
                  )}

                  {test.instructions && (
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                      <span className="font-bold">Preparation Instructions:</span>{' '}
                      {test.instructions}
                    </div>
                  )}

                  {test.resultsSummary ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-200">
                      <span className="font-bold">Doctor Results Summary:</span>{' '}
                      {test.resultsSummary}
                    </div>
                  ) : (
                    test.status !== 'cancelled' && (
                      <p className="text-[11px] italic text-[var(--text-muted)]">
                        Results summary not yet available.
                      </p>
                    )
                  )}

                  {test.notes && (
                    <p className="text-xs text-[var(--text-muted)]">
                      <strong>Notes:</strong> {test.notes}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-primary)] pt-3 text-xs">
            <span className="text-[var(--text-secondary)]">
              Page <strong>{pagination.page}</strong> of{' '}
              <strong>{pagination.totalPages}</strong> ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage || loading}
                onClick={() => updateFilters({ page: pagination.page - 1 })}
                className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold disabled:opacity-50 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => updateFilters({ page: pagination.page + 1 })}
                className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {previewTest && (
        <TestReportPreviewModal
          test={previewTest}
          onClose={() => setPreviewTest(null)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
};
