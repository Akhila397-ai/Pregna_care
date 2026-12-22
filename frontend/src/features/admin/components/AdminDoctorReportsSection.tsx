import React, { useEffect, useState } from 'react';
import { useAdmin } from '../hooks/useAdmin';
import type {
  AdminDoctorReportReason,
  AdminDoctorReportStatus,
} from '../types/admin.types';

const STATUS_META: Record<
  AdminDoctorReportStatus,
  { label: string; badge: string }
> = {
  submitted: {
    label: 'Submitted',
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  under_investigation: {
    label: 'Under Investigation',
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  },
  resolved: {
    label: 'Resolved',
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
};

const REASON_LABELS: Record<AdminDoctorReportReason, string> = {
  unprofessional_behavior: 'Unprofessional Behavior',
  missed_appointment: 'Missed Appointment',
  incorrect_prescription: 'Incorrect Prescription',
  billing_issue: 'Billing Issue',
  other: 'Other',
};

const formatDateTime = (iso?: string): string => {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString();
};

export const AdminDoctorReportsSection: React.FC = () => {
  const {
    doctorReports,
    doctorReportsPagination,
    doctorReportsSummary,
    doctorReportsLoading,
    doctorReportsError,
    selectedDoctorReport,
    selectedDoctorReportLoading,
    selectedDoctorReportError,
    actionLoading,
    getDoctorReports,
    getDoctorReportById,
    resolveDoctorReport,
    clearSelectedDoctorReport,
  } = useAdmin();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminDoctorReportStatus | ''>('');
  const [reasonFilter, setReasonFilter] = useState<AdminDoctorReportReason | ''>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const limit = 10;

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [remarksInput, setRemarksInput] = useState('');
  const [nextStatus, setNextStatus] = useState<'under_investigation' | 'resolved'>('resolved');
  const [modalError, setModalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    void getDoctorReports({
      page,
      limit,
      search: appliedSearch || undefined,
      status: statusFilter || undefined,
      reason: reasonFilter || undefined,
      sort: sortOrder,
    }).catch(() => undefined);
  }, [getDoctorReports, page, limit, appliedSearch, statusFilter, reasonFilter, sortOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (doctorReportsLoading) return;
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    if (doctorReportsLoading) return;
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setReasonFilter('');
    setSortOrder('newest');
    setPage(1);
  };

  const handleOpenDetail = (reportId: string) => {
    if (selectedDoctorReportLoading) return;
    setModalError(null);
    setRemarksInput('');
    setNextStatus('resolved');
    setDetailModalOpen(true);
    void getDoctorReportById(reportId)
      .then((item) => {
        setRemarksInput(item.adminRemarks || '');
        setNextStatus(
          item.status === 'under_investigation' ? 'resolved' : 'resolved'
        );
      })
      .catch(() => undefined);
  };

  const handleCloseDetail = () => {
    setDetailModalOpen(false);
    setModalError(null);
    setRemarksInput('');
    clearSelectedDoctorReport();
  };

  const handleUpdateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorReport || actionLoading) return;
    const trimmed = remarksInput.trim();
    if (!trimmed) {
      setModalError('Admin remarks are required.');
      return;
    }

    setModalError(null);
    setSuccessMessage(null);
    try {
      await resolveDoctorReport({
        reportId: selectedDoctorReport.id,
        adminRemarks: trimmed,
        status: nextStatus,
      });
      setSuccessMessage(
        nextStatus === 'under_investigation'
          ? 'Doctor report marked as under investigation.'
          : 'Doctor report resolved successfully.'
      );
      handleCloseDetail();
      await getDoctorReports({
        page,
        limit,
        search: appliedSearch || undefined,
        status: statusFilter || undefined,
        reason: reasonFilter || undefined,
        sort: sortOrder,
      }).catch(() => undefined);
    } catch (err: unknown) {
      setModalError(
        typeof err === 'string' ? err : 'Failed to update doctor report.'
      );
    }
  };

  return (
    <section className="bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-primary)] shadow-xs space-y-5 mt-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Doctor Issue Reports
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Review patient-submitted doctor complaints, inspect linked appointment context, and record resolution remarks.
          </p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 self-start sm:self-auto">
          Admin Review
        </span>
      </div>

      {successMessage && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Cards */}
      {doctorReportsSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Reports', value: doctorReportsSummary.total },
            { label: 'Submitted', value: doctorReportsSummary.submitted },
            {
              label: 'Under Investigation',
              value: doctorReportsSummary.underInvestigation,
            },
            { label: 'Resolved', value: doctorReportsSummary.resolved },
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
            placeholder="Search doctor, patient, or description..."
            disabled={doctorReportsLoading}
            className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-emerald-500 focus:bg-[var(--bg-card)] transition disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={doctorReportsLoading}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
          >
            Search
          </button>
        </div>

        <div className="lg:col-span-3">
          <select
            value={statusFilter}
            disabled={doctorReportsLoading}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as AdminDoctorReportStatus | '');
            }}
            className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500 disabled:opacity-60"
          >
            <option value="">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_investigation">Under Investigation</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        <div className="lg:col-span-3">
          <select
            value={reasonFilter}
            disabled={doctorReportsLoading}
            onChange={(e) => {
              setPage(1);
              setReasonFilter(e.target.value as AdminDoctorReportReason | '');
            }}
            className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500 disabled:opacity-60"
          >
            <option value="">All Report Types</option>
            <option value="unprofessional_behavior">Unprofessional Behavior</option>
            <option value="missed_appointment">Missed Appointment</option>
            <option value="incorrect_prescription">Incorrect Prescription</option>
            <option value="billing_issue">Billing Issue</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="lg:col-span-2 flex gap-2">
          <select
            value={sortOrder}
            disabled={doctorReportsLoading}
            onChange={(e) => {
              setPage(1);
              setSortOrder(e.target.value as 'newest' | 'oldest');
            }}
            className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500 disabled:opacity-60"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
          {(appliedSearch || statusFilter || reasonFilter || sortOrder !== 'newest') && (
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={doctorReportsLoading}
              className="px-2.5 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition disabled:opacity-50"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Error State */}
      {doctorReportsError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <span>{doctorReportsError}</span>
          <button
            type="button"
            disabled={doctorReportsLoading}
            onClick={() =>
              void getDoctorReports({
                page,
                limit,
                search: appliedSearch || undefined,
                status: statusFilter || undefined,
                reason: reasonFilter || undefined,
                sort: sortOrder,
              }).catch(() => undefined)
            }
            className="font-semibold underline ml-3"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      {doctorReportsLoading ? (
        <div className="py-10 text-center text-xs text-[var(--text-muted)]">
          Loading doctor reports...
        </div>
      ) : doctorReports.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-primary)] rounded-xl">
          No doctor reports match the current filters.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-primary)] text-[var(--text-muted)]">
                <th className="py-2.5 pr-3 font-semibold">Report Type</th>
                <th className="py-2.5 pr-3 font-semibold">Doctor</th>
                <th className="py-2.5 pr-3 font-semibold">Patient</th>
                <th className="py-2.5 pr-3 font-semibold">Submitted</th>
                <th className="py-2.5 pr-3 font-semibold">Status</th>
                <th className="py-2.5 pr-3 font-semibold">Admin Review</th>
                <th className="py-2.5 text-right font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-primary)]">
              {doctorReports.map((report) => {
                const statusMeta = STATUS_META[report.status] || STATUS_META.submitted;
                return (
                  <tr key={report.id} className="hover:bg-[var(--bg-muted)]/40 transition">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {REASON_LABELS[report.reason] || report.reason}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 max-w-[220px]">
                        {report.description}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {report.doctorName ? `Dr. ${report.doctorName}` : 'Doctor'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {report.doctorEmail || `ID: ${report.doctorId.slice(-6)}`}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {report.patientName || 'Patient'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {report.patientEmail || `ID: ${report.patientId.slice(-6)}`}
                      </p>
                    </td>
                    <td className="py-3 pr-3 text-[var(--text-secondary)]">
                      {new Date(report.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badge}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-[var(--text-secondary)] max-w-[200px]">
                      {report.adminRemarks ? (
                        <span className="line-clamp-1" title={report.adminRemarks}>
                          {report.adminRemarks}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">Pending review</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(report.id)}
                        disabled={selectedDoctorReportLoading}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-500 hover:text-emerald-600 text-[11px] font-semibold text-[var(--text-primary)] transition disabled:opacity-50"
                      >
                        {report.status === 'resolved' ? 'Inspect' : 'Review'}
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
      {doctorReportsPagination && doctorReportsPagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-primary)] text-xs">
          <p className="text-[var(--text-secondary)]">
            Page {doctorReportsPagination.page} of {doctorReportsPagination.totalPages} ({doctorReportsPagination.total} total)
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!doctorReportsPagination.hasPrevPage || doctorReportsLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 transition"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!doctorReportsPagination.hasNextPage || doctorReportsLoading}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 transition"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Doctor Report Details & Resolution Modal */}
      {detailModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-muted)]/40">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Doctor Report Details
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Inspect issue details and record administrative resolution.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDetail}
                className="w-8 h-8 rounded-lg bg-[var(--bg-muted)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {selectedDoctorReportLoading ? (
                <p className="py-8 text-center text-[var(--text-muted)]">
                  Loading report details...
                </p>
              ) : selectedDoctorReportError ? (
                <p className="text-rose-600">{selectedDoctorReportError}</p>
              ) : selectedDoctorReport ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)]">
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Report Type</p>
                      <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                        {REASON_LABELS[selectedDoctorReport.reason] ||
                          selectedDoctorReport.reason}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        Submitted: {formatDateTime(selectedDoctorReport.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Status</p>
                      <span
                        className={`mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          (STATUS_META[selectedDoctorReport.status] || STATUS_META.submitted)
                            .badge
                        }`}
                      >
                        {(STATUS_META[selectedDoctorReport.status] || STATUS_META.submitted).label}
                      </span>
                      {selectedDoctorReport.resolvedAt && (
                        <p className="text-[11px] text-[var(--text-muted)] mt-1">
                          Resolved: {formatDateTime(selectedDoctorReport.resolvedAt)}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Doctor Reported</p>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {selectedDoctorReport.doctorName
                          ? `Dr. ${selectedDoctorReport.doctorName}`
                          : 'Doctor'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {selectedDoctorReport.doctorEmail || selectedDoctorReport.doctorId}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)] font-medium">Submitted By Patient</p>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {selectedDoctorReport.patientName || 'Patient'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {selectedDoctorReport.patientEmail || selectedDoctorReport.patientId}
                      </p>
                    </div>
                  </div>

                  {selectedDoctorReport.appointmentId && (
                    <div className="p-3.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)]">
                      <p className="font-semibold text-[var(--text-primary)] mb-1">
                        Linked Appointment Context
                      </p>
                      <p className="text-[var(--text-secondary)]">
                        Date: {selectedDoctorReport.appointmentDate || '—'} · Time:{' '}
                        {selectedDoctorReport.appointmentTimeSlot || '—'} · Status:{' '}
                        {selectedDoctorReport.appointmentStatus || '—'}
                      </p>
                    </div>
                  )}

                  <div className="p-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] space-y-1.5">
                    <p className="font-semibold text-[var(--text-primary)]">
                      Issue Description
                    </p>
                    <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                      {selectedDoctorReport.description}
                    </p>
                  </div>

                  {selectedDoctorReport.status === 'resolved' ? (
                    <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 space-y-1.5">
                      <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Resolution Remarks
                      </p>
                      <p className="text-[var(--text-primary)]">
                        {selectedDoctorReport.adminRemarks || 'Resolved by administration.'}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleUpdateReport} className="space-y-3 pt-2 border-t border-[var(--border-primary)]">
                      <div>
                        <label className="block font-semibold text-[var(--text-primary)] mb-1.5">
                          Action
                        </label>
                        <select
                          value={nextStatus}
                          disabled={actionLoading}
                          onChange={(e) =>
                            setNextStatus(
                              e.target.value as 'under_investigation' | 'resolved'
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500"
                        >
                          <option value="under_investigation">
                            Mark Under Investigation
                          </option>
                          <option value="resolved">Mark Resolved</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-[var(--text-primary)] mb-1.5">
                          Admin Remarks <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          value={remarksInput}
                          disabled={actionLoading}
                          onChange={(e) => {
                            setRemarksInput(e.target.value);
                            setModalError(null);
                          }}
                          rows={3}
                          placeholder="Record investigation notes or resolution summary..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500 focus:bg-[var(--bg-card)] resize-none"
                        />
                      </div>

                      {modalError && (
                        <p className="text-rose-500 text-xs">{modalError}</p>
                      )}

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleCloseDetail}
                          disabled={actionLoading}
                          className="px-4 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={actionLoading || !remarksInput.trim()}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
                        >
                          {actionLoading
                            ? 'Saving...'
                            : nextStatus === 'under_investigation'
                            ? 'Update Status'
                            : 'Resolve Report'}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
