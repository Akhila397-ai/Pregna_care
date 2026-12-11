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

export const PrescriptionDocumentPreviewModal: React.FC<
  PrescriptionDocumentPreviewModalProps
> = ({ prescription, actor, onClose, onDownload }) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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
  }, [actor, prescription.id]);

  const isPdf = prescription.document?.mimeType === 'application/pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border-primary)]">
          <div className="min-w-0">
            <h3 className="text-base font-black text-[var(--text-primary)] truncate">
              Prescription Document
            </h3>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {prescription.document?.originalFileName}
              {prescription.document
                ? ` • ${formatFileSize(prescription.document.fileSize)}`
                : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDownload(prescription)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
            >
              Download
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

        <div className="flex-1 bg-[var(--bg-surface)] p-4 overflow-auto min-h-[380px] flex items-center justify-center">
          {loading && (
            <div className="flex flex-col items-center gap-2 text-xs text-[var(--text-secondary)]">
              <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <span>Loading encrypted document securely...</span>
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
                'Prescription Document'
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
      </div>
    </div>
  );
};
