import React, { useEffect, useState } from 'react';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { testRecordApi } from '../api/testRecord.api';
import type { TestRecord } from '../types/testRecord.types';
import {
  formatReportSize,
  formatTestDate,
  getTestTypeLabel,
} from '../utils/testRecord.utils';

interface TestReportPreviewModalProps {
  test: TestRecord;
  onClose: () => void;
  onDownload: (test: TestRecord) => void;
}

export const TestReportPreviewModal: React.FC<TestReportPreviewModalProps> = ({
  test,
  onClose,
  onDownload,
}) => {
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
        const { blob } = await testRecordApi.fetchReportBlob(test.id, 'inline');
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      } catch (err: unknown) {
        if (!active) return;
        const msg =
          (err as AppAxiosError).userFriendlyMessage ||
          'Unable to load test report preview.';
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
  }, [test.id]);

  const isPdf = test.report?.mimeType === 'application/pdf';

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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-primary)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-black text-[var(--text-primary)]">
              {test.testName} — Report
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {getTestTypeLabel(test.testType)} · {formatTestDate(test.testDate)}{' '}
              {test.report ? `· ${formatReportSize(test.report.fileSize)}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDownload(test)}
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report preview"
              className="rounded-xl px-3 py-2 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto bg-[var(--bg-surface)] p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm font-medium text-[var(--text-muted)]">
                Loading secure test report...
              </p>
            </div>
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm font-semibold text-rose-600">{error}</p>
              <button
                type="button"
                onClick={() => onDownload(test)}
                className="rounded-xl border border-[var(--border-primary)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                Download Report Instead
              </button>
            </div>
          ) : objectUrl ? (
            isPdf ? (
              <iframe
                src={objectUrl}
                title={`${test.testName} report`}
                className="h-full w-full rounded-2xl border border-[var(--border-primary)] bg-white"
              />
            ) : (
              <div className="flex min-h-full items-center justify-center">
                <img
                  src={objectUrl}
                  alt={`${test.testName} report`}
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
