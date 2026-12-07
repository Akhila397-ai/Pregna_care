import React, { useEffect, useMemo, useState } from 'react';
import { ConfirmModal } from '@/features/admin/components/ConfirmModal';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { medicalRecordApi } from '../api/medicalRecord.api';
import { useMedicalRecords } from '../hooks/useMedicalRecords';
import type {
  MedicalRecord,
  MedicalRecordCategory,
  MedicalRecordSortOrder,
  UploadMedicalRecordPayload,
} from '../types/medicalRecord.types';
import {
  MEDICAL_RECORD_CATEGORY_OPTIONS,
  formatDocumentDate,
  formatFileSize,
  formatFileTypeLabel,
  formatUploadDate,
  getCategoryMeta,
  groupRecordsByMonthYear,
} from '../utils/medicalRecord.utils';
import { MedicalRecordSummaryCards } from './MedicalRecordSummaryCards';
import { MedicalRecordUploadModal } from './MedicalRecordUploadModal';
import { MedicalRecordPreviewModal } from './MedicalRecordPreviewModal';

const CATEGORY_TABS: { value: MedicalRecordCategory | ''; label: string }[] = [
  { value: '', label: 'All Documents' },
  ...MEDICAL_RECORD_CATEGORY_OPTIONS.map((option) => ({
    value: option.value,
    label: option.shortLabel,
  })),
];

const controlClass =
  'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500';

export const MedicalRecordsView: React.FC = () => {
  const {
    items,
    pagination,
    summary,
    filters,
    loading,
    uploading,
    uploadProgress,
    deleting,
    error,
    successMessage,
    loadRecords,
    updateFilters,
    clearFilters,
    clearMessages,
    uploadRecord,
    removeRecord,
  } = useMedicalRecords();

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<MedicalRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<MedicalRecord | null>(
    null
  );
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(filters.search ?? '');

  useEffect(() => {
    void loadRecords(filters);
  }, [filters, loadRecords]);

  // Debounce title search
  useEffect(() => {
    const timer = setTimeout(() => {
      if ((filters.search ?? '') !== searchInput) {
        updateFilters({ search: searchInput, page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, updateFilters]);

  const groupedRecords = useMemo(
    () => groupRecordsByMonthYear(items),
    [items]
  );

  const hasActiveFilters = Boolean(
    filters.category ||
      filters.startDate ||
      filters.endDate ||
      filters.search ||
      filters.sort !== 'newest'
  );

  const handleOpenUpload = () => {
    clearMessages();
    setDownloadError(null);
    setUploadOpen(true);
  };

  const handleUploadSubmit = async (payload: UploadMedicalRecordPayload) => {
    const ok = await uploadRecord(payload);
    if (ok) {
      setUploadOpen(false);
      const nextFilters = { ...filters, page: 1 };
      if (filters.page !== 1) {
        updateFilters({ page: 1 });
      }
      void loadRecords(nextFilters);
    }
  };

  const handleDownload = async (record: MedicalRecord) => {
    setDownloadError(null);
    setDownloadingId(record.id);
    try {
      const { blob } = await medicalRecordApi.fetchRecordBlob(
        record.id,
        'download'
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = record.originalFileName || record.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const msg =
        (err as AppAxiosError).userFriendlyMessage ||
        'Unable to download the document right now.';
      setDownloadError(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    const ok = await removeRecord(deletingRecord.id);
    if (ok) {
      setDeletingRecord(null);
      const nextPage =
        items.length === 1 && pagination.page > 1
          ? pagination.page - 1
          : pagination.page;
      const nextFilters = { ...filters, page: nextPage };
      if (nextPage !== filters.page) {
        updateFilters({ page: nextPage });
      }
      void loadRecords(nextFilters);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-2">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)]">
            Medical Records
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Securely store and manage your pregnancy-related medical documents.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenUpload}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
        >
          + Upload Document
        </button>
      </div>

      {/* Privacy & Non-Diagnostic Notice */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
        <span className="font-bold">Private Vault:</span> Your uploaded reports are stored privately and accessible only to you and doctors directly involved in your care. PregnaCare stores your files for reference and does not interpret clinical test results.
      </div>

      {/* Feedback banners */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={clearMessages}
            aria-label="Dismiss notification"
            className="cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {(downloadError || (error && !uploadOpen)) && (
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
      <MedicalRecordSummaryCards summary={summary} loading={loading} />

      {/* Category Navigation */}
      <div
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        role="tablist"
        aria-label="Filter medical records by category"
      >
        {CATEGORY_TABS.map((tab) => {
          const active = (filters.category ?? '') === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => updateFilters({ category: tab.value, page: 1 })}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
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

      {/* Filters & Document Listing */}
      <section className="space-y-5 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              Search by Title
            </label>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search ultrasound, CBC, prescription..."
              className={`w-full ${controlClass}`}
            />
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
                  sort: e.target.value as MedicalRecordSortOrder,
                  page: 1,
                })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="newest">Document Date: Newest</option>
              <option value="oldest">Document Date: Oldest</option>
              <option value="upload_newest">Uploaded: Newest</option>
              <option value="upload_oldest">Uploaded: Oldest</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                clearFilters();
              }}
              className="rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/30 cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        )}

        {/* Loading / Empty / Grouped Records */}
        {loading && items.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--text-muted)]">
            Loading your medical records...
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-12 px-4 text-center space-y-2">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {hasActiveFilters
                ? 'No medical documents match your filters'
                : 'No medical documents uploaded yet'}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {hasActiveFilters
                ? 'Try changing the category tab, search term, or date range.'
                : 'Upload ultrasound scans, blood test reports, prescriptions, and consultation notes to keep everything organized.'}
            </p>
            {!hasActiveFilters && (
              <button
                type="button"
                onClick={handleOpenUpload}
                className="mt-2 inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                + Upload Your First Document
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {groupedRecords.map((group) => (
              <div key={group.key} className="space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-1.5">
                  <h2 className="text-xs font-black uppercase tracking-wider text-[var(--text-secondary)]">
                    {group.label}
                  </h2>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {group.items.length}{' '}
                    {group.items.length === 1 ? 'document' : 'documents'}
                  </span>
                </div>

                <ul className="space-y-3">
                  {group.items.map((record) => {
                    const catMeta = getCategoryMeta(record.category);
                    const isPdf = record.mimeType === 'application/pdf';
                    const isDownloading = downloadingId === record.id;

                    return (
                      <li
                        key={record.id}
                        className="flex flex-col gap-3 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 transition hover:shadow-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                              isPdf
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300'
                            }`}
                          >
                            {formatFileTypeLabel(record.mimeType)}
                          </div>

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
                                {record.title}
                              </h3>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${catMeta.badge}`}
                              >
                                {catMeta.shortLabel}
                              </span>
                            </div>

                            <p className="text-xs text-[var(--text-secondary)]">
                              Date: {formatDocumentDate(record.documentDate)} ·
                              Uploaded: {formatUploadDate(record.uploadDate)} ·{' '}
                              {formatFileSize(record.fileSize)}
                            </p>

                            {record.description && (
                              <p className="break-words text-xs text-[var(--text-muted)]">
                                {record.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(record)}
                            className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-3 py-1.5 text-[var(--text-primary)] transition hover:border-emerald-400 cursor-pointer"
                          >
                            Preview
                          </button>

                          <button
                            type="button"
                            disabled={isDownloading}
                            onClick={() => void handleDownload(record)}
                            className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-3 py-1.5 text-emerald-700 transition hover:border-emerald-400 disabled:opacity-50 dark:text-emerald-300 cursor-pointer"
                          >
                            {isDownloading ? 'Downloading...' : 'Download'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingRecord(record)}
                            className="rounded-xl px-3 py-1.5 text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-primary)] pt-3 text-xs">
            <span className="text-[var(--text-secondary)]">
              Page <strong>{pagination.page}</strong> of{' '}
              <strong>{pagination.totalPages}</strong> ({pagination.total}{' '}
              documents)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage || loading}
                onClick={() => updateFilters({ page: pagination.page - 1 })}
                className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => updateFilters({ page: pagination.page + 1 })}
                className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Upload Modal */}
      {uploadOpen && (
        <MedicalRecordUploadModal
          defaultCategory={
            filters.category ? filters.category : 'ultrasound'
          }
          uploading={uploading}
          uploadProgress={uploadProgress}
          serverError={error}
          onClose={() => setUploadOpen(false)}
          onSubmit={handleUploadSubmit}
        />
      )}

      {/* Secure Preview Modal */}
      {previewRecord && (
        <MedicalRecordPreviewModal
          record={previewRecord}
          onClose={() => setPreviewRecord(null)}
          onDownload={handleDownload}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deletingRecord)}
        title="Delete Medical Document"
        message={
          deletingRecord
            ? `Are you sure you want to permanently delete "${deletingRecord.title}"? The stored file will also be removed and cannot be recovered.`
            : ''
        }
        confirmText="Delete Document"
        confirmVariant="danger"
        isLoading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeletingRecord(null)}
      />
    </div>
  );
};
