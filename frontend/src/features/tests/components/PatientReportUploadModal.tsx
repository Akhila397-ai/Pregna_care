import React, { useEffect, useRef, useState } from 'react';
import {
  formatFileSize,
  todayDateKey,
  validateClientMedicalFile,
} from '@/features/medicalRecords/utils/medicalRecord.utils';
import type {
  SubmitTestRequestReportPayload,
  TestRequest,
} from '../types/testRequest.types';
import {
  formatRequestDate,
  getRequestCategoryLabel,
} from '../utils/testRequest.utils';

export const MAX_REPORT_ATTACHMENTS = 5;

interface SelectedAttachment {
  key: string;
  file: File;
  previewUrl: string;
}

interface PatientReportUploadModalProps {
  request: TestRequest;
  uploading: boolean;
  uploadProgress: number;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: SubmitTestRequestReportPayload) => Promise<void>;
}

const inputClass =
  'w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15';

const labelClass =
  'block text-xs font-bold text-[var(--text-secondary)] mb-1.5';

export const PatientReportUploadModal: React.FC<
  PatientReportUploadModalProps
> = ({
  request,
  uploading,
  uploadProgress,
  serverError,
  onClose,
  onSubmit,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const [reportDate, setReportDate] = useState(todayDateKey());
  const [patientNotes, setPatientNotes] = useState('');
  const [attachments, setAttachments] = useState<SelectedAttachment[]>([]);
  const [activePreviewKey, setActivePreviewKey] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmReady, setConfirmReady] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      for (const url of previewUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      previewUrlsRef.current = [];
    };
  }, []);

  const handleFilesPick = (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);

    const nextItems: SelectedAttachment[] = [...attachments];
    let errorMsg = '';

    for (const file of incoming) {
      if (nextItems.length >= MAX_REPORT_ATTACHMENTS) {
        errorMsg = `You can attach up to ${MAX_REPORT_ATTACHMENTS} files per investigation.`;
        break;
      }

      const fileErr = validateClientMedicalFile(file);
      if (fileErr) {
        errorMsg = `${file.name}: ${fileErr}`;
        continue;
      }

      const duplicate = nextItems.some(
        (existing) =>
          existing.file.name === file.name &&
          existing.file.size === file.size
      );
      if (duplicate) {
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);
      const key = `${file.name}-${file.size}-${file.lastModified}-${nextItems.length}`;
      nextItems.push({ key, file, previewUrl });
    }

    setAttachments(nextItems);
    if (!activePreviewKey && nextItems.length > 0) {
      setActivePreviewKey(nextItems[0].key);
    }
    setConfirmReady(false);
    setFieldErrors((prev) => ({ ...prev, files: errorMsg }));
  };

  const removeAttachment = (key: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter(
          (url) => url !== target.previewUrl
        );
      }
      const remaining = prev.filter((item) => item.key !== key);
      if (activePreviewKey === key) {
        setActivePreviewKey(remaining[0]?.key ?? null);
      }
      return remaining;
    });
    setConfirmReady(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    handleFilesPick(event.dataTransfer.files);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};

    if (!reportDate) {
      errors.reportDate = 'Please select the report date.';
    }

    if (patientNotes.trim().length > 1000) {
      errors.patientNotes = 'Notes must be 1000 characters or fewer.';
    }

    if (attachments.length === 0) {
      errors.files = 'Please attach at least one PDF, JPG, JPEG, or PNG report file.';
    }

    if (!confirmReady) {
      errors.confirm = 'Please review your selected files and confirm before submitting.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    await onSubmit({
      reportDate,
      patientNotes: patientNotes.trim() || undefined,
      files: attachments.map((item) => item.file),
    });
  };

  const activePreview =
    attachments.find((item) => item.key === activePreviewKey) ??
    attachments[0] ??
    null;
  const activeIsPdf = activePreview?.file.type === 'application/pdf';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !uploading) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-primary)] px-5 py-4 sm:px-6">
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Submit Requested Report
            </span>
            <h2 className="mt-1.5 text-lg font-black text-[var(--text-primary)]">
              Upload Report: {request.testName}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Requested by{' '}
              {request.doctorName
                ? `Dr. ${request.doctorName}`
                : 'your primary doctor'}{' '}
              · Requested {formatRequestDate(request.requestedDate)}
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close report upload modal"
            className="rounded-xl px-3 py-1.5 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 cursor-pointer shrink-0"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {serverError && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {serverError}
            </div>
          )}

          {/* Auto-populated Investigation & Category + Report Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Test Name</label>
              <input
                type="text"
                readOnly
                value={request.testName}
                className={`${inputClass} opacity-85 cursor-not-allowed`}
              />
            </div>

            <div>
              <label className={labelClass}>Test Category</label>
              <input
                type="text"
                readOnly
                value={getRequestCategoryLabel(request.category)}
                className={`${inputClass} opacity-85 cursor-not-allowed`}
              />
            </div>

            <div>
              <label className={labelClass}>Report Date *</label>
              <input
                type="date"
                value={reportDate}
                max={todayDateKey()}
                disabled={uploading}
                onChange={(e) => {
                  setReportDate(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, reportDate: '' }));
                }}
                className={inputClass}
              />
              {fieldErrors.reportDate && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.reportDate}
                </p>
              )}
            </div>
          </div>

          {/* Multi-file Dropzone */}
          <div>
            <label className={labelClass}>
              Report Attachments * (PDF, JPG, JPEG, PNG · Up to {MAX_REPORT_ATTACHMENTS} files, 10 MB each)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploading) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-5 text-center transition cursor-pointer ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-500/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                disabled={uploading}
                onChange={(e) => {
                  handleFilesPick(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="space-y-1">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  Drag &amp; drop one or more report files here, or click to browse
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Attach your lab PDF, radiologist summary, or ultrasound scan images ({attachments.length}/{MAX_REPORT_ATTACHMENTS} selected)
                </p>
              </div>
            </div>
            {fieldErrors.files && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                {fieldErrors.files}
              </p>
            )}
          </div>

          {/* Selected Attachments List */}
          {attachments.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
                <span>Selected Files ({attachments.length})</span>
                <span>Click a file to preview</span>
              </div>
              <ul className="space-y-1.5">
                {attachments.map((item) => {
                  const isPreviewing = activePreview?.key === item.key;
                  return (
                    <li
                      key={item.key}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                        isPreviewing
                          ? 'border-emerald-500/50 bg-emerald-500/5'
                          : 'border-[var(--border-primary)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[var(--text-primary)]">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {formatFileSize(item.file.size)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActivePreviewKey(item.key)}
                          className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] cursor-pointer"
                        >
                          {isPreviewing ? 'Previewing' : 'Preview'}
                        </button>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => removeAttachment(item.key)}
                          className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Local Pre-Submission Document Preview */}
          {activePreview && (
            <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text-secondary)] truncate">
                  Preview: {activePreview.file.name}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                  {formatFileSize(activePreview.file.size)}
                </span>
              </div>

              {activeIsPdf ? (
                <iframe
                  src={activePreview.previewUrl}
                  title={`Preview of ${activePreview.file.name}`}
                  className="h-52 w-full rounded-xl border border-[var(--border-primary)] bg-white"
                />
              ) : (
                <div className="flex justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-2">
                  <img
                    src={activePreview.previewUrl}
                    alt={activePreview.file.name}
                    className="max-h-52 rounded-lg object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {/* Optional Patient Notes */}
          <div>
            <label className={labelClass}>Additional Patient Notes</label>
            <textarea
              rows={2}
              maxLength={1000}
              disabled={uploading}
              value={patientNotes}
              onChange={(e) => {
                setPatientNotes(e.target.value);
                setFieldErrors((prev) => ({ ...prev, patientNotes: '' }));
              }}
              placeholder="Any observations, diagnostic centre name, or questions for your doctor..."
              className={inputClass}
            />
            {fieldErrors.patientNotes && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.patientNotes}
              </p>
            )}
          </div>

          {/* Pre-submission Confirmation */}
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3.5 space-y-1">
            <label className="flex items-start gap-2.5 text-xs text-[var(--text-primary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmReady}
                disabled={uploading}
                onChange={(e) => {
                  setConfirmReady(e.target.checked);
                  setFieldErrors((prev) => ({ ...prev, confirm: '' }));
                }}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border-primary)] text-emerald-600 focus:ring-emerald-500"
              />
              <span>
                I confirm that the attached{' '}
                <strong>{attachments.length || 0}</strong> file
                {attachments.length === 1 ? '' : 's'} belong to{' '}
                <strong>{request.testName}</strong> and are ready to submit to{' '}
                {request.doctorName
                  ? `Dr. ${request.doctorName}`
                  : 'my primary doctor'}
                .
              </span>
            </label>
            {fieldErrors.confirm && (
              <p className="pl-6 text-xs font-medium text-rose-600 dark:text-rose-400">
                {fieldErrors.confirm}
              </p>
            )}
          </div>

          {/* Upload Progress */}
          {uploading && (
            <div className="space-y-1.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <span>Uploading securely to private storage...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                <div
                  className="h-full bg-emerald-600 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-primary)] px-5 py-4 sm:px-6 bg-[var(--bg-surface)]">
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {uploading
              ? `Uploading (${uploadProgress}%)...`
              : 'Confirm & Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
};
