import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doctorApi } from '../api/doctor.api';
import type {
  DoctorPatientMedicalRecordsResponse,
  DoctorPatientSummary,
} from '../types/doctor.types';
import { medicalRecordApi } from '@/features/medicalRecords/api/medicalRecord.api';
import type {
  MedicalRecord,
  MedicalRecordCategory,
} from '@/features/medicalRecords/types/medicalRecord.types';
import {
  MEDICAL_RECORD_CATEGORY_OPTIONS,
  formatDocumentDate,
  formatFileSize,
  getCategoryMeta,
} from '@/features/medicalRecords/utils/medicalRecord.utils';
import { MedicalRecordPreviewModal } from '@/features/medicalRecords/components/MedicalRecordPreviewModal';
import { getAuthErrorMessage } from '@/app/store/slices/auth.slice';

interface DoctorMedicalRecordsViewProps {
  patients: DoctorPatientSummary[];
  onBackToDashboard: () => void;
}

export const DoctorMedicalRecordsView: React.FC<
  DoctorMedicalRecordsViewProps
> = ({ patients, onBackToDashboard }) => {
  const navigate = useNavigate();
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    patients[0]?.patientId || ''
  );
  const [categoryFilter, setCategoryFilter] = useState<
    MedicalRecordCategory | ''
  >('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [recordsResponse, setRecordsResponse] =
    useState<DoctorPatientMedicalRecordsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [previewRecord, setPreviewRecord] = useState<MedicalRecord | null>(
    null
  );

  const effectivePatientId =
    selectedPatientId &&
    patients.some((p) => p.patientId === selectedPatientId)
      ? selectedPatientId
      : patients[0]?.patientId || '';

  const loadPatientRecords = useCallback(async () => {
    if (!effectivePatientId) {
      setRecordsResponse(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await doctorApi.getMyPatientMedicalRecords(
        effectivePatientId,
        {
          page: 1,
          limit: 30,
          sort: sortOrder,
          category: categoryFilter || undefined,
          search: searchQuery.trim() || undefined,
        }
      );
      setRecordsResponse(res.data);
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(
          err,
          'Unable to load medical records for this patient.'
        )
      );
    } finally {
      setLoading(false);
    }
  }, [effectivePatientId, categoryFilter, searchQuery, sortOrder]);

  useEffect(() => {
    void loadPatientRecords();
  }, [loadPatientRecords]);

  const handleDownloadRecord = async (record: MedicalRecord) => {
    try {
      const { blob } = await medicalRecordApi.fetchRecordBlob(
        record.id,
        'download'
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = record.originalFileName || record.title;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(
        getAuthErrorMessage(err, 'Unable to download medical document.')
      );
    }
  };

  const selectedPatient = patients.find(
    (p) => p.patientId === effectivePatientId
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[var(--text-primary)]">
            Authorized Patient Medical Records
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Access shared medical documents strictly for active primary-care
            patients who have enabled record-sharing consent.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {effectivePatientId && (
            <button
              type="button"
              onClick={() => navigate(`/doctor/patients/${effectivePatientId}`)}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] hover:border-emerald-500 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
            >
              Open Patient Chart →
            </button>
          )}
          <button
            type="button"
            onClick={onBackToDashboard}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>

      {patients.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center space-y-2">
          <p className="text-sm font-black text-[var(--text-primary)]">
            No active primary-care patients yet
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            Medical records are strictly scoped to patients with an active
            primary doctor relationship and enabled record sharing consent.
          </p>
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                Select Primary Patient
              </span>
              <select
                value={effectivePatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
              >
                {patients.map((p) => (
                  <option key={p.patientId} value={p.patientId}>
                    {p.name}
                    {p.pregnancyWeek ? ` (Week ${p.pregnancyWeek})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                Category
              </span>
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as MedicalRecordCategory | ''
                  )
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
              >
                <option value="">All Categories</option>
                {MEDICAL_RECORD_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                Search Title / File
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search records..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                Sort Order
              </span>
              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(e.target.value as 'newest' | 'oldest')
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] animate-pulse space-y-2"
                >
                  <div className="h-4 w-52 bg-[var(--bg-muted)] rounded" />
                  <div className="h-3 w-72 bg-[var(--bg-muted)] rounded" />
                </div>
              ))}
            </div>
          ) : recordsResponse && !recordsResponse.consentGranted ? (
            <div className="p-8 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-center space-y-2">
              <p className="text-sm font-black text-amber-800 dark:text-amber-300">
                Medical Record Sharing Not Enabled
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-200 max-w-lg mx-auto">
                {selectedPatient?.name || 'This patient'} has not granted medical
                record sharing consent in their Primary Doctor preferences. You
                can still review reports submitted directly for your test
                requests inside their Patient Chart.
              </p>
            </div>
          ) : !recordsResponse?.records ||
            recordsResponse.records.items.length === 0 ? (
            <div className="p-10 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center space-y-2">
              <p className="text-sm font-black text-[var(--text-primary)]">
                No medical records found
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                No shared documents match the current filters for{' '}
                {selectedPatient?.name || 'this patient'}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recordsResponse.records.items.map((record) => {
                const catMeta = getCategoryMeta(record.category);
                return (
                  <div
                    key={record.id}
                    className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                          {catMeta.label}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {formatDocumentDate(record.documentDate)} •{' '}
                          {formatFileSize(record.fileSize)}
                        </span>
                      </div>

                      <h3 className="text-sm font-black text-[var(--text-primary)] truncate">
                        {record.title}
                      </h3>
                      {record.description && (
                        <p className="text-xs text-[var(--text-secondary)]">
                          {record.description}
                        </p>
                      )}
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        File: {record.originalFileName}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewRecord(record)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                      >
                        Secure Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDownloadRecord(record)}
                        className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] hover:border-emerald-500 text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {previewRecord && (
        <MedicalRecordPreviewModal
          record={previewRecord}
          onClose={() => setPreviewRecord(null)}
          onDownload={(rec) => void handleDownloadRecord(rec)}
        />
      )}
    </div>
  );
};
