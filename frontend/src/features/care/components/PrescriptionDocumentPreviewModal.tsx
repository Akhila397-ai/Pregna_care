import React, { useEffect, useState } from 'react';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { careApi } from '../api/care.api';
import type { Prescription } from '../types/care.types';

interface PrescriptionDocumentPreviewModalProps {
  prescription: Prescription;
  actor: 'patient' | 'doctor';
  onClose: () => void;
  onDownload: (prescription: Prescription) => void;
}

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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

export const PrescriptionDocumentPreviewModal: React.FC<
  PrescriptionDocumentPreviewModalProps
> = ({ prescription, actor, onClose, onDownload }) => {
  const hasUploadedFile = Boolean(prescription.document);
  const [viewMode, setViewMode] = useState<'sheet' | 'file'>(
    hasUploadedFile ? 'file' : 'sheet'
  );
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (viewMode !== 'file') return;

    let active = true;
    let createdUrl: string | null = null;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const { blob } =
          actor === 'patient'
            ? await careApi.fetchPatientPrescriptionDocBlob(
                prescription.id,
                'inline'
              )
            : await careApi.fetchDoctorPrescriptionDocBlob(
                prescription.id,
                'inline'
              );
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      } catch (err: unknown) {
        if (!active) return;
        const msg =
          (err as AppAxiosError).userFriendlyMessage ||
          'Unable to load prescription document.';
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [actor, prescription.id, viewMode]);

  const isPdf = !hasUploadedFile || prescription.document?.mimeType === 'application/pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border-primary)]">
          <div className="min-w-0">
            <h3 className="text-base font-black text-[var(--text-primary)] truncate">
              Prescription Document
            </h3>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {prescription.document
                ? `${prescription.document.originalFileName} • ${formatFileSize(prescription.document.fileSize)}`
                : `Issued ${formatDateShort(prescription.prescriptionDate)} • Generated Digital Clinical Prescription`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('sheet')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  viewMode === 'sheet'
                    ? 'bg-emerald-600 text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Rx Sheet
              </button>
              <button
                type="button"
                onClick={() => setViewMode('file')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  viewMode === 'file'
                    ? 'bg-emerald-600 text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {hasUploadedFile ? 'Attached File' : 'PDF Preview'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => onDownload(prescription)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
            >
              Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document preview"
              className="w-8 h-8 rounded-full bg-[var(--bg-muted)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] flex items-center justify-center text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 bg-[var(--bg-surface)] p-5 overflow-auto min-h-[400px]">
          {viewMode === 'sheet' ? (
            <div className="max-w-3xl mx-auto rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-6 sm:p-8 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--border-primary)]">
                <div className="space-y-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    PregnaCare Clinical Prescription
                  </p>
                  <h4 className="text-lg font-black text-[var(--text-primary)]">
                    {prescription.doctorName || 'Prescribing Doctor'}
                  </h4>
                  {(prescription.doctorQualification ||
                    prescription.doctorSpecialization) && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {[
                        prescription.doctorQualification,
                        prescription.doctorSpecialization,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  {prescription.doctorRegistrationNumber && (
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                      Medical Reg. No.: {prescription.doctorRegistrationNumber}
                    </p>
                  )}
                </div>

                <div className="text-xs text-[var(--text-secondary)] sm:text-right space-y-1">
                  {prescription.doctorClinicName && (
                    <p className="font-bold text-[var(--text-primary)]">
                      {prescription.doctorClinicName}
                    </p>
                  )}
                  {prescription.doctorClinicAddress && (
                    <p>{prescription.doctorClinicAddress}</p>
                  )}
                  <p>
                    Date:{' '}
                    <strong className="text-[var(--text-primary)]">
                      {formatDateShort(prescription.prescriptionDate)}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[var(--bg-surface)] rounded-xl border border-[var(--border-primary)] px-4 py-3">
                <span>
                  Patient:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {prescription.patientName || 'PregnaCare Patient'}
                  </strong>
                </span>
                <span className="uppercase font-bold px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                  {prescription.status}
                </span>
              </div>

              {prescription.status === 'cancelled' &&
                prescription.discontinueReason && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                    <strong>Discontinued Reason: </strong>
                    {prescription.discontinueReason}
                  </div>
                )}

              <div className="space-y-3">
                <h5 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  Rx Medications ({prescription.medications.length})
                </h5>
                <div className="space-y-2.5">
                  {prescription.medications.map((med, idx) => (
                    <div
                      key={`${med.medicationName}-${idx}`}
                      className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                        med.status === 'discontinued'
                          ? 'border-rose-500/30 bg-rose-500/5 opacity-85'
                          : 'border-[var(--border-primary)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-[var(--text-primary)]">
                          {idx + 1}. {med.medicationName} — {med.dosage}
                        </span>
                        {med.status === 'discontinued' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                            DISCONTINUED
                          </span>
                        )}
                      </div>
                      <p className="text-[var(--text-secondary)]">
                        Frequency: {med.frequency} · Route:{' '}
                        {(med.route || 'oral').replace(/_/g, ' ')} · Duration:{' '}
                        {med.duration}
                        {med.mealTiming
                          ? ` · ${med.mealTiming.replace(/_/g, ' ')}`
                          : ''}
                      </p>
                      {(med.startDate || med.endDate) && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Course: {formatDateShort(med.startDate)}
                          {med.endDate ? ` to ${formatDateShort(med.endDate)}` : ''}
                        </p>
                      )}
                      {med.instructions && (
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          Instructions: {med.instructions}
                        </p>
                      )}
                      {med.status === 'discontinued' && med.discontinueReason && (
                        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          Discontinued reason: {med.discontinueReason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {prescription.generalInstructions && (
                <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)] block mb-1">
                    General Clinical Instructions
                  </strong>
                  {prescription.generalInstructions}
                </div>
              )}

              <div className="pt-4 border-t border-[var(--border-primary)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                <span>
                  {prescription.doctorVerified
                    ? `Verified by ${prescription.doctorName || 'Prescribing Doctor'}${prescription.doctorRegistrationNumber ? ` (Reg. ${prescription.doctorRegistrationNumber})` : ''}${prescription.verifiedAt ? ` on ${formatDateShort(prescription.verifiedAt)}` : ''}`
                    : 'Draft / Pending Formal Verification'}
                </span>
                <span>Rx ID: {prescription.id}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center min-h-[380px]">
              {loading && (
                <div className="flex flex-col items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                  <span>Loading encrypted prescription PDF...</span>
                </div>
              )}

              {!loading && error && (
                <div className="text-center space-y-2 max-w-md p-6">
                  <p className="text-sm font-bold text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                </div>
              )}

              {!loading && !error && objectUrl && isPdf && (
                <iframe
                  src={objectUrl}
                  title={
                    prescription.document?.originalFileName ||
                    'Prescription PDF'
                  }
                  className="w-full h-[65vh] rounded-2xl border border-[var(--border-primary)] bg-white"
                />
              )}

              {!loading && !error && objectUrl && !isPdf && (
                <img
                  src={objectUrl}
                  alt={
                    prescription.document?.originalFileName ||
                    'Prescription Document'
                  }
                  className="max-h-[68vh] max-w-full object-contain rounded-2xl border border-[var(--border-primary)] shadow-xs"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
