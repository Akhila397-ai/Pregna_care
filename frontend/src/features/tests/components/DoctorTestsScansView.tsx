import React, { useEffect, useRef, useState } from 'react';
import { ConfirmModal } from '@/features/admin/components/ConfirmModal';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { testRecordApi } from '../api/testRecord.api';
import { useTestRecords } from '../hooks/useTestRecords';
import type {
  CreateTestPayload,
  TestBucket,
  TestRecord,
  TestSortOrder,
  TestStatus,
  TestType,
  UpdateTestPayload,
} from '../types/testRecord.types';
import {
  TEST_STATUS_OPTIONS,
  TEST_TYPE_OPTIONS,
  formatReportSize,
  formatTestDate,
  formatTestTime,
  getTestStatusMeta,
  getTestTypeLabel,
  validateReportFileClient,
} from '../utils/testRecord.utils';
import { DoctorTestFormModal } from './DoctorTestFormModal';
import { TestReportPreviewModal } from './TestReportPreviewModal';

interface DoctorTestsScansViewProps {
  initialPatientId?: string;
}

const BUCKET_TABS: { value: TestBucket; label: string }[] = [
  { value: 'all', label: 'All Tests' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed & Results' },
];

const controlClass =
  'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500';

export const DoctorTestsScansView: React.FC<DoctorTestsScansViewProps> = ({
  initialPatientId = '',
}) => {
  const {
    items,
    pagination,
    summary,
    assignedPatients,
    filters,
    loading,
    patientsLoading,
    saving,
    uploadingReport,
    uploadProgress,
    deleting,
    error,
    successMessage,
    loadAssignedPatients,
    loadTests,
    updateFilters,
    clearFilters,
    clearMessages,
    createTest,
    updateTest,
    updateTestStatus,
    uploadReport,
    removeTest,
  } = useTestRecords();

  const reportInputRef = useRef<HTMLInputElement>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<TestRecord | null>(null);
  const [statusModalTest, setStatusModalTest] = useState<TestRecord | null>(
    null
  );
  const [nextStatus, setNextStatus] = useState<TestStatus>('completed');
  const [statusSummary, setStatusSummary] = useState('');
  const [statusNotes, setStatusNotes] = useState('');

  const [reportTargetTest, setReportTargetTest] = useState<TestRecord | null>(
    null
  );
  const [reportError, setReportError] = useState<string | null>(null);
  const [previewTest, setPreviewTest] = useState<TestRecord | null>(null);
  const [deletingTest, setDeletingTest] = useState<TestRecord | null>(null);
  const [cancellingTest, setCancellingTest] = useState<TestRecord | null>(null);

  useEffect(() => {
    void loadAssignedPatients();
  }, [loadAssignedPatients]);

  useEffect(() => {
    if (initialPatientId) {
      updateFilters({ patientId: initialPatientId, page: 1 });
    }
  }, [initialPatientId, updateFilters]);

  useEffect(() => {
    void loadTests(filters);
  }, [filters, loadTests]);

  const refreshList = (targetFilters = filters) => {
    void loadTests(targetFilters);
  };

  const openCreate = () => {
    clearMessages();
    setEditingTest(null);
    setFormOpen(true);
  };

  const openEdit = (test: TestRecord) => {
    clearMessages();
    setEditingTest(test);
    setFormOpen(true);
  };

  const handleCreate = async (payload: CreateTestPayload) => {
    const ok = await createTest(payload);
    if (ok) {
      setFormOpen(false);
      refreshList({ ...filters, page: 1 });
    }
  };

  const handleUpdate = async (testId: string, payload: UpdateTestPayload) => {
    const ok = await updateTest(testId, payload);
    if (ok) {
      setFormOpen(false);
      setEditingTest(null);
      refreshList();
    }
  };

  const openStatusModal = (test: TestRecord) => {
    clearMessages();
    setStatusModalTest(test);
    setNextStatus(
      test.status === 'scheduled' ? 'results_available' : test.status
    );
    setStatusSummary(test.resultsSummary ?? '');
    setStatusNotes(test.notes ?? '');
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalTest) return;
    const ok = await updateTestStatus(statusModalTest.id, {
      status: nextStatus,
      resultsSummary: statusSummary.trim() || null,
      notes: statusNotes.trim() || null,
    });
    if (ok) {
      setStatusModalTest(null);
      refreshList();
    }
  };

  const triggerReportUpload = (test: TestRecord) => {
    clearMessages();
    setReportError(null);
    setReportTargetTest(test);
    reportInputRef.current?.click();
  };

  const handleReportFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file || !reportTargetTest) return;

    const validationError = validateReportFileClient(file);
    if (validationError) {
      setReportError(validationError);
      return;
    }

    const ok = await uploadReport(reportTargetTest.id, file);
    if (ok) {
      setReportTargetTest(null);
      refreshList();
    }
  };

  const handleDownloadReport = async (test: TestRecord) => {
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
      setReportError(
        (err as AppAxiosError).userFriendlyMessage ||
          'Unable to download report.'
      );
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingTest) return;
    const ok = await updateTestStatus(cancellingTest.id, {
      status: 'cancelled',
    });
    if (ok) {
      setCancellingTest(null);
      refreshList();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTest) return;
    const ok = await removeTest(deletingTest.id);
    if (ok) {
      setDeletingTest(null);
      refreshList();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Hidden file input for report upload */}
      <input
        ref={reportInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={(e) => void handleReportFileSelected(e)}
      />

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] flex items-center gap-2">
            <span>🧪</span> Patient Tests &amp; Scans
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
            Order tests and prenatal scans, upload lab reports, and publish clinical summaries for your assigned patients.
          </p>
        </div>

        <button
          type="button"
          disabled={patientsLoading || assignedPatients.length === 0}
          onClick={openCreate}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          + Add Test / Scan
        </button>
      </div>

      {/* Feedback banners */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <span>{successMessage}</span>
          <button type="button" onClick={clearMessages} className="cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {(reportError || (error && !formOpen)) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <span>{reportError || error}</span>
          <button
            type="button"
            onClick={() => {
              setReportError(null);
              clearMessages();
            }}
            className="cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {uploadingReport && (
        <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-4 space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <span>Uploading report securely...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Summary Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Total', value: summary.total },
          { label: 'Upcoming', value: summary.upcoming },
          { label: 'Completed', value: summary.completed },
          { label: 'Results Ready', value: summary.resultsAvailable },
          { label: 'Cancelled', value: summary.cancelled },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-3.5"
          >
            <p className="text-[11px] font-bold text-[var(--text-muted)]">
              {stat.label}
            </p>
            <p className="mt-1 text-xl font-black text-[var(--text-primary)]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Bucket Tabs + Filters */}
      <div className="rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {BUCKET_TABS.map((tab) => {
              const active = filters.bucket === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() =>
                    updateFilters({ bucket: tab.value, status: '', page: 1 })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'border border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-emerald-400'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {(filters.patientId ||
            filters.testType ||
            filters.status ||
            filters.startDate ||
            filters.endDate ||
            filters.sort !== 'newest') && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              Patient
            </label>
            <select
              value={filters.patientId ?? ''}
              onChange={(e) =>
                updateFilters({ patientId: e.target.value, page: 1 })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="">All assigned patients</option>
              {assignedPatients.map((pat) => (
                <option key={pat.id} value={pat.id}>
                  {pat.name}
                </option>
              ))}
            </select>
          </div>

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
              Sort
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

        {/* List */}
        {loading && items.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">
            Loading patient tests...
          </p>
        ) : assignedPatients.length === 0 && !patientsLoading ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-10 text-center text-xs text-[var(--text-secondary)]">
            You do not have any assigned patients yet. Patients appear here once they book a consultation or connect with you as their primary doctor.
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-10 text-center space-y-2">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              No tests or scans found
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Use &ldquo;+ Add Test / Scan&rdquo; to schedule a test or scan for an assigned patient.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((test) => {
              const statusMeta = getTestStatusMeta(test.status);

              return (
                <li
                  key={test.id}
                  className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 space-y-3"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-black text-[var(--text-primary)]">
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
                      </div>

                      <p className="text-xs text-[var(--text-secondary)]">
                        Patient: <strong>{test.patientName || 'Patient'}</strong> · 📅{' '}
                        {formatTestDate(test.testDate)} ({formatTestTime(test.testTime)}) · 🏥{' '}
                        {test.hospitalName}
                      </p>

                      {test.resultsSummary && (
                        <p className="text-xs text-emerald-700 dark:text-emerald-300">
                          <strong>Results:</strong> {test.resultsSummary}
                        </p>
                      )}

                      {test.hasReport && test.report && (
                        <p className="text-xs text-sky-700 dark:text-sky-300">
                          📎 Report: {test.report.originalFileName} (
                          {formatReportSize(test.report.fileSize)})
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(test)}
                        className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-2.5 py-1.5 hover:border-emerald-400 cursor-pointer"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => openStatusModal(test)}
                        className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-2.5 py-1.5 text-emerald-700 hover:border-emerald-400 dark:text-emerald-300 cursor-pointer"
                      >
                        Status &amp; Results
                      </button>

                      <button
                        type="button"
                        disabled={uploadingReport}
                        onClick={() => triggerReportUpload(test)}
                        className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-2.5 py-1.5 text-sky-700 hover:border-sky-400 dark:text-sky-300 cursor-pointer"
                      >
                        {test.hasReport ? 'Replace Report' : 'Upload Report'}
                      </button>

                      {test.hasReport && (
                        <button
                          type="button"
                          onClick={() => setPreviewTest(test)}
                          className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-2.5 py-1.5 hover:border-emerald-400 cursor-pointer"
                        >
                          View Report
                        </button>
                      )}

                      {test.status === 'scheduled' && (
                        <button
                          type="button"
                          onClick={() => setCancellingTest(test)}
                          className="rounded-xl px-2.5 py-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                        >
                          Cancel Test
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeletingTest(test)}
                        className="rounded-xl px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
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
      </div>

      {/* Create / Edit Modal */}
      {formOpen && (
        <DoctorTestFormModal
          initial={editingTest}
          patients={assignedPatients}
          defaultPatientId={filters.patientId || undefined}
          saving={saving}
          serverError={error}
          onClose={() => {
            setFormOpen(false);
            setEditingTest(null);
          }}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
        />
      )}

      {/* Status & Results Modal */}
      {statusModalTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={(e) => void handleStatusSubmit(e)}
            className="w-full max-w-md rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Update Status &amp; Results
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {statusModalTest.testName} · {statusModalTest.patientName}
            </p>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Status
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as TestStatus)}
                className={`w-full ${controlClass} py-2.5 text-sm`}
              >
                {TEST_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Results Summary
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={statusSummary}
                onChange={(e) => setStatusSummary(e.target.value)}
                placeholder="Enter test findings or clinical summary..."
                className={`w-full ${controlClass} py-2.5 text-sm resize-none`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Additional Notes
              </label>
              <input
                type="text"
                maxLength={1000}
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                className={`w-full ${controlClass} py-2.5 text-sm`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setStatusModalTest(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Update'}
              </button>
            </div>
          </form>
        </div>
      )}

      {previewTest && (
        <TestReportPreviewModal
          test={previewTest}
          onClose={() => setPreviewTest(null)}
          onDownload={handleDownloadReport}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(cancellingTest)}
        title="Cancel Scheduled Test"
        message={
          cancellingTest
            ? `Cancel "${cancellingTest.testName}" for ${cancellingTest.patientName || 'this patient'}? Upcoming reminders will be cancelled while preserving the historical record.`
            : ''
        }
        confirmText="Cancel Test"
        confirmVariant="warning"
        isLoading={saving}
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => setCancellingTest(null)}
      />

      <ConfirmModal
        isOpen={Boolean(deletingTest)}
        title="Delete Test Record"
        message={
          deletingTest
            ? `Are you sure you want to delete "${deletingTest.testName}"? Any attached report file and upcoming reminder will also be removed.`
            : ''
        }
        confirmText="Delete Test"
        confirmVariant="danger"
        isLoading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeletingTest(null)}
      />
    </div>
  );
};
