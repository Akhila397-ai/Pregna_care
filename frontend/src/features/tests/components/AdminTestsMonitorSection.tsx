import React, { useEffect, useState } from 'react';
import { useAdmin } from '@/features/admin/hooks/useAdmin';
import type {
  AdminTestRequestItem,
  AdminTestRequestReportFilter,
  AdminTestRequestStatus,
} from '@/features/admin/types/admin.types';
import { testRecordApi } from '../api/testRecord.api';
import type { AdminTestOverview } from '../types/testRecord.types';
import {
  formatTestDate,
  getTestStatusMeta,
  getTestTypeLabel,
} from '../utils/testRecord.utils';

const REQUEST_STATUS_META: Record<
  AdminTestRequestStatus,
  { label: string; badge: string }
> = {
  REQUESTED: {
    label: 'Requested',
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  AWAITING_REPORT: {
    label: 'Awaiting Report',
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  REPORT_SUBMITTED: {
    label: 'Report Submitted',
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  },
  ADDITIONAL_INFO_REQUIRED: {
    label: 'More Info Required',
    badge:
      'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
  },
  REVIEWED: {
    label: 'Reviewed',
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
  CANCELLED: {
    label: 'Cancelled',
    badge:
      'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  },
};

const CATEGORY_LABELS: Record<AdminTestRequestItem['category'], string> = {
  blood_test: 'Blood Test',
  ultrasound_scan: 'Ultrasound / Scan',
  urine_test: 'Urine Test',
  other: 'Other',
};

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString();
};

export const AdminTestsMonitorSection: React.FC = () => {
  const {
    testRequests,
    testRequestsPagination,
    testRequestsSummary,
    testRequestsLoading,
    testRequestsError,
    selectedTestRequest,
    selectedTestRequestLoading,
    selectedTestRequestError,
    getTestRequests,
    getTestRequestById,
    clearSelectedTestRequest,
  } = useAdmin();

  const [activeTab, setActiveTab] = useState<'requests' | 'records'>('requests');

  // TestRequest monitoring filters
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminTestRequestStatus | ''>('');
  const [reportFilter, setReportFilter] = useState<AdminTestRequestReportFilter | ''>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const limit = 10;

  // Detail & secure report preview state
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Preserved TestRecord overview state
  const [recordOverview, setRecordOverview] = useState<AdminTestOverview | null>(null);
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);

  useEffect(() => {
    void getTestRequests({
      page,
      limit,
      search: appliedSearch || undefined,
      status: statusFilter || undefined,
      reportStatus: reportFilter || undefined,
      sort: sortOrder,
    }).catch(() => undefined);
  }, [getTestRequests, page, limit, appliedSearch, statusFilter, reportFilter, sortOrder]);

  const handleSelectRecordsTab = () => {
    setActiveTab('records');
    if (recordOverview !== null || recordLoading) return;
    setRecordLoading(true);
    setRecordError(null);
    void testRecordApi
      .getAdminOverview()
      .then((data) => {
        setRecordOverview(data);
      })
      .catch(() => {
        setRecordError('Unable to load scheduled test record metrics.');
      })
      .finally(() => {
        setRecordLoading(false);
      });
  };

  const handleCloseDetailModal = () => {
    setDetailModalOpen(false);
    clearSelectedTestRequest();
  };

  const handleOpenDetail = (requestId: string) => {
    if (selectedTestRequestLoading) return;
    setDetailModalOpen(true);
    void getTestRequestById(requestId).catch(() => undefined);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (testRequestsLoading) return;
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    if (testRequestsLoading) return;
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setReportFilter('');
    setSortOrder('newest');
    setPage(1);
  };

  return (
    <section className="bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-primary)] shadow-xs space-y-5">
      {/* Header & Mode Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Tests &amp; Scans Platform Monitoring
            </h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
              Read-Only · Privacy Protected
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Monitor doctor-ordered TestRequests, report uploads, and review progress without modifying clinical decisions.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--bg-muted)] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'requests'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Doctor TestRequests
          </button>
          <button
            type="button"
            onClick={handleSelectRecordsTab}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'records'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Scheduled TestRecords
          </button>
        </div>
      </div>

      {activeTab === 'requests' ? (
        <>
          {/* Summary Counts */}
          {testRequestsSummary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                { label: 'Total Requests', value: testRequestsSummary.total, filterStatus: '' as const },
                { label: 'Pending Upload', value: testRequestsSummary.requested, filterStatus: 'REQUESTED' as const },
                { label: 'Report Submitted', value: testRequestsSummary.reportSubmitted, filterStatus: 'REPORT_SUBMITTED' as const },
                { label: 'Info Required', value: testRequestsSummary.additionalInfoRequired, filterStatus: 'ADDITIONAL_INFO_REQUIRED' as const },
                { label: 'Reviewed', value: testRequestsSummary.reviewed, filterStatus: 'REVIEWED' as const },
                { label: 'Urgent Pending', value: testRequestsSummary.urgent, filterStatus: 'REQUESTED' as const },
                { label: 'Cancelled', value: testRequestsSummary.cancelled, filterStatus: 'CANCELLED' as const },
                { label: 'Scan Requests', value: testRequestsSummary.scanRequests ?? 0, filterStatus: '' as const },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={testRequestsLoading}
                  onClick={() => {
                    setPage(1);
                    setStatusFilter(item.filterStatus);
                  }}
                  className="text-left rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3 hover:border-emerald-500/50 transition disabled:opacity-60"
                >
                  <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xl font-black text-[var(--text-primary)]">
                    {item.value}
                  </p>
                </button>
              ))}
            </div>
          )}

          {/* Search, Filters & Sort */}
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
          >
            <div className="lg:col-span-4 flex gap-2">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search patient, doctor, or test..."
                disabled={testRequestsLoading}
                className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-emerald-500 focus:bg-[var(--bg-card)] transition disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={testRequestsLoading}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                Search
              </button>
            </div>

            <div className="lg:col-span-3">
              <select
                value={statusFilter}
                disabled={testRequestsLoading}
                onChange={(e) => {
                  setPage(1);
                  setStatusFilter(e.target.value as AdminTestRequestStatus | '');
                }}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="">All Request Statuses</option>
                <option value="REQUESTED">Requested</option>
                <option value="AWAITING_REPORT">Awaiting Report</option>
                <option value="REPORT_SUBMITTED">Report Submitted</option>
                <option value="ADDITIONAL_INFO_REQUIRED">More Info Required</option>
                <option value="REVIEWED">Reviewed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div className="lg:col-span-3">
              <select
                value={reportFilter}
                disabled={testRequestsLoading}
                onChange={(e) => {
                  setPage(1);
                  setReportFilter(
                    e.target.value as AdminTestRequestReportFilter | ''
                  );
                }}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="">All Upload / Review States</option>
                <option value="uploaded">Report Uploaded</option>
                <option value="not_uploaded">No Report Uploaded</option>
                <option value="awaiting_review">Awaiting Doctor Review</option>
                <option value="reviewed">Reviewed by Doctor</option>
                <option value="additional_info_required">
                  Additional Info Requested
                </option>
              </select>
            </div>

            <div className="lg:col-span-2 flex gap-2">
              <select
                value={sortOrder}
                disabled={testRequestsLoading}
                onChange={(e) => {
                  setPage(1);
                  setSortOrder(e.target.value as 'newest' | 'oldest');
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500 disabled:opacity-60"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
              {(appliedSearch || statusFilter || reportFilter || sortOrder !== 'newest') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  disabled={testRequestsLoading}
                  className="px-2.5 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition disabled:opacity-50"
                >
                  Reset
                </button>
              )}
            </div>
          </form>

          {/* Error State */}
          {testRequestsError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
              <span>{testRequestsError}</span>
              <button
                type="button"
                disabled={testRequestsLoading}
                onClick={() =>
                  void getTestRequests({
                    page,
                    limit,
                    search: appliedSearch || undefined,
                    status: statusFilter || undefined,
                    reportStatus: reportFilter || undefined,
                    sort: sortOrder,
                  }).catch(() => undefined)
                }
                className="font-semibold underline ml-3"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading / Empty / Table */}
          {testRequestsLoading ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              Loading test requests...
            </div>
          ) : testRequests.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-primary)] rounded-xl">
              No test requests match the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-primary)] text-[var(--text-muted)]">
                    <th className="py-2.5 pr-3 font-semibold">Test / Category</th>
                    <th className="py-2.5 pr-3 font-semibold">Patient</th>
                    <th className="py-2.5 pr-3 font-semibold">Doctor</th>
                    <th className="py-2.5 pr-3 font-semibold">Requested Date</th>
                    <th className="py-2.5 pr-3 font-semibold">Status</th>
                    <th className="py-2.5 pr-3 font-semibold">Report Upload</th>
                    <th className="py-2.5 pr-3 font-semibold">Review Status</th>
                    <th className="py-2.5 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-primary)]">
                  {testRequests.map((item) => {
                    const statusMeta = REQUEST_STATUS_META[item.status];
                    return (
                      <tr key={item.id} className="hover:bg-[var(--bg-muted)]/40 transition">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {item.testName}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {CATEGORY_LABELS[item.category]}
                            {item.priority === 'urgent' ? ' · Urgent' : ''}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[var(--text-primary)]">
                            {item.patientName || 'Patient'}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            ID: {item.patientId.slice(-6)}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[var(--text-primary)]">
                            {item.doctorName ? `Dr. ${item.doctorName}` : 'Doctor'}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            ID: {item.doctorId.slice(-6)}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-[var(--text-secondary)]">
                          {item.requestedDate}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badge}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          {item.reportUploaded ? (
                            <div>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                Uploaded ({item.reportCount})
                              </span>
                              {item.reportSubmittedAt && (
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {new Date(item.reportSubmittedAt).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-[var(--text-muted)]">Pending</span>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-[var(--text-secondary)]">
                          {item.reviewStatus === 'reviewed'
                            ? 'Reviewed'
                            : item.reviewStatus === 'additional_info_required'
                            ? 'More Info Needed'
                            : 'Not Reviewed'}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(item.id)}
                            disabled={selectedTestRequestLoading}
                            className="px-2.5 py-1 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-500 hover:text-emerald-600 text-[11px] font-semibold text-[var(--text-primary)] transition disabled:opacity-50"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {testRequestsPagination && testRequestsPagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-primary)] text-xs">
              <p className="text-[var(--text-secondary)]">
                Page {testRequestsPagination.page} of {testRequestsPagination.totalPages} ({testRequestsPagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!testRequestsPagination.hasPrevPage || testRequestsLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 transition"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!testRequestsPagination.hasNextPage || testRequestsLoading}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 transition"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      ) : recordLoading ? (
        <p className="py-6 text-center text-xs text-[var(--text-muted)]">
          Loading scheduled test record metrics...
        </p>
      ) : recordError ? (
        <p className="text-xs text-rose-600">{recordError}</p>
      ) : recordOverview ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Total Tests', value: recordOverview.summary.total },
              { label: 'Scheduled', value: recordOverview.summary.upcoming },
              { label: 'Completed', value: recordOverview.summary.completed },
              { label: 'Results Ready', value: recordOverview.summary.resultsAvailable },
              { label: 'Cancelled', value: recordOverview.summary.cancelled },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3"
              >
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {item.label}
                </p>
                <p className="mt-1 text-xl font-black text-[var(--text-primary)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {recordOverview.recentRecords.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-primary)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-semibold">Test Type</th>
                    <th className="py-2 pr-3 font-semibold">Test Date</th>
                    <th className="py-2 pr-3 font-semibold">Facility</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Artifacts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-primary)]">
                  {recordOverview.recentRecords.slice(0, 8).map((row) => {
                    const meta = getTestStatusMeta(row.status);
                    return (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                          {getTestTypeLabel(row.testType)}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                          {formatTestDate(row.testDate)}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                          {row.hospitalName}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2.5 text-[var(--text-secondary)]">
                          {row.hasReport ? 'Report' : 'No report'} ·{' '}
                          {row.hasResults ? 'Summary' : 'Pending'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}

      {/* Read-Only TestRequest Detail Modal */}
      {detailModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-muted)]/40">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Test Request Inspection (Read-Only)
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Administrative monitoring view — clinical actions are restricted to doctors and patients.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDetailModal}
                className="w-8 h-8 rounded-lg bg-[var(--bg-muted)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {selectedTestRequestLoading ? (
                <p className="py-8 text-center text-[var(--text-muted)]">
                  Loading test request details...
                </p>
              ) : selectedTestRequestError ? (
                <p className="text-rose-600">{selectedTestRequestError}</p>
              ) : selectedTestRequest ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)]">
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Test Name</p>
                      <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                        {selectedTestRequest.testName}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {CATEGORY_LABELS[selectedTestRequest.category]} · Priority:{' '}
                        {selectedTestRequest.priority}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Request Status</p>
                      <span
                        className={`mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          REQUEST_STATUS_META[selectedTestRequest.status].badge
                        }`}
                      >
                        {REQUEST_STATUS_META[selectedTestRequest.status].label}
                      </span>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1">
                        Requested: {selectedTestRequest.requestedDate}
                        {selectedTestRequest.dueDate
                          ? ` · Due: ${selectedTestRequest.dueDate}`
                          : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Patient</p>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {selectedTestRequest.patientName || 'Patient'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        ID: {selectedTestRequest.patientId}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Requesting Doctor</p>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {selectedTestRequest.doctorName
                          ? `Dr. ${selectedTestRequest.doctorName}`
                          : 'Doctor'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        ID: {selectedTestRequest.doctorId}
                      </p>
                    </div>
                  </div>

                  {selectedTestRequest.cancelReason && (
                    <div className="p-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] space-y-2">
                      <p className="text-rose-600 dark:text-rose-400">
                        <span className="font-semibold">Cancel Reason: </span>
                        {selectedTestRequest.cancelReason}
                      </p>
                    </div>
                  )}

                  {/* Operational Report Status Summary (No Private Medical File Access) */}
                  <div className="p-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] space-y-1.5">
                    <h4 className="font-bold text-[var(--text-primary)]">
                      Report Submission Status
                    </h4>
                    <p className="text-[var(--text-secondary)]">
                      Uploaded: {selectedTestRequest.reportUploaded ? 'Yes' : 'No'} ·{' '}
                      Attached Files: {selectedTestRequest.reportCount} ·{' '}
                      Submitted: {formatDateTime(selectedTestRequest.reportSubmittedAt)}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Medical report contents, uploaded files, and clinical notes are restricted to the patient and authorized care team.
                    </p>
                  </div>

                  {/* Review Timeline */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-[var(--text-primary)]">
                      Review History ({selectedTestRequest.reviewHistory.length})
                    </h4>
                    {selectedTestRequest.reviewHistory.length === 0 ? (
                      <p className="text-[var(--text-muted)] italic">
                        No doctor review entries recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selectedTestRequest.reviewHistory.map((entry, idx) => (
                          <div
                            key={`${entry.reviewedAt}-${idx}`}
                            className="p-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <p className="font-semibold text-[var(--text-primary)]">
                                {entry.reviewStatus === 'reviewed'
                                  ? 'Marked as Reviewed'
                                  : 'Additional Information Requested'}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                Reviewed: {formatDateTime(entry.reviewedAt)} · Shared with patient:{' '}
                                {entry.sharedWithPatient ? 'Yes' : 'No'}
                              </p>
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)]">
                              {entry.followUpRecommended ? 'Follow-up recommended · ' : ''}
                              {entry.additionalTestsRequired ? 'Additional tests ordered' : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
