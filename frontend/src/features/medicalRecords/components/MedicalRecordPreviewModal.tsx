import React, { useEffect, useState } from 'react';
import { medicalRecordApi } from '../api/medicalRecord.api';
import type { MedicalRecord } from '../types/medicalRecord.types';
import {
  formatDocumentDate,
  formatFileSize,
  formatFileTypeLabel,
  getCategoryMeta,
} from '../utils/medicalRecord.utils';
import type { AppAxiosError } from '@/shared/api/axiosInstance';

interface MedicalRecordPreviewModalProps {
  record: MedicalRecord;
  onClose: () => void;
  onDownload: (record: MedicalRecord) => void;
}

export const MedicalRecordPreviewModal: React.FC<
  MedicalRecordPreviewModalProps
> = ({ record, onClose, onDownload }) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const loadPreview = async () => {
      setLoading(true);
      setError(null);
      try {
        const { blob } = await medicalRecordApi.fetchRecordBlob(
          record.id,
          'view'
        );
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      } catch (err: unknown) {
        if (!active) return;
        const msg =
          (err as AppAxiosError).userFriendlyMessage ||
          'Unable to load document preview.';
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPreview();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [record.id]);

  const catMeta = getCategoryMeta(record.category);
  const isPdf = record.mimeType === 'application/pdf';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-primary)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-black text-[var(--text-primary)]">
                {record.title}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${catMeta.badge}`}
              >
                {catMeta.shortLabel}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Document date: {formatDocumentDate(record.documentDate)} ·{' '}
              {formatFileTypeLabel(record.mimeType)} ·{' '}
              {formatFileSize(record.fileSize)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDownload(record)}
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-xl px-3 py-2 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>

        {/* Viewer body */}
        <div className="relative flex-1 overflow-auto bg-[var(--bg-surface)] p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Loading secure document preview...
              </p>
            </div>
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm font-semibold text-rose-600">{error}</p>
              <button
                type="button"
                onClick={() => onDownload(record)}
                className="rounded-xl border border-[var(--border-primary)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                Try Downloading Instead
              </button>
            </div>
          ) : objectUrl ? (
            isPdf ? (
              <iframe
                src={objectUrl}
                title={record.title}
                className="h-full w-full rounded-2xl border border-[var(--border-primary)] bg-white"
              />
            ) : (
              <div className="flex min-h-full items-center justify-center">
                <img
                  src={objectUrl}
                  alt={record.title}
                  className="max-h-[72vh] max-w-full rounded-2xl border border-[var(--border-primary)] object-contain shadow-sm"
                />
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
};
