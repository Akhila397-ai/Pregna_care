import React, { useRef, useState } from 'react';
import type {
  MedicalRecordCategory,
  UploadMedicalRecordPayload,
} from '../types/medicalRecord.types';
import {
  MEDICAL_RECORD_CATEGORY_OPTIONS,
  formatFileSize,
  todayDateKey,
  validateClientMedicalFile,
} from '../utils/medicalRecord.utils';

interface MedicalRecordUploadModalProps {
  defaultCategory?: MedicalRecordCategory;
  uploading: boolean;
  uploadProgress: number;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: UploadMedicalRecordPayload) => void;
}

const inputClass =
  'w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10';

const labelClass =
  'block text-xs font-bold text-[var(--text-secondary)] mb-1.5';

export const MedicalRecordUploadModal: React.FC<
  MedicalRecordUploadModalProps
> = ({
  defaultCategory = 'ultrasound',
  uploading,
  uploadProgress,
  serverError,
  onClose,
  onSubmit,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<MedicalRecordCategory>(defaultCategory);
  const [documentDate, setDocumentDate] = useState(todayDateKey());
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    const fileErr = validateClientMedicalFile(file);
    if (fileErr) {
      setSelectedFile(null);
      setFieldErrors((prev) => ({ ...prev, file: fileErr }));
      return;
    }

    setSelectedFile(file);
    setFieldErrors((prev) => ({ ...prev, file: '' }));
    if (!title.trim()) {
      const base = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      setTitle(base.slice(0, 120));
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    const file = event.dataTransfer.files?.[0] ?? null;
    handleFilePick(file);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};

    if (!title.trim()) {
      errors.title = 'Document title is required.';
    } else if (title.trim().length > 120) {
      errors.title = 'Document title must be 120 characters or fewer.';
    }

    if (!documentDate) {
      errors.documentDate = 'Please select the document date.';
    }

    if (description.trim().length > 1000) {
      errors.description = 'Description must be 1000 characters or fewer.';
    }

    const fileErr = validateClientMedicalFile(selectedFile);
    if (fileErr) {
      errors.file = fileErr;
    }

    if (Object.keys(errors).length > 0 || !selectedFile) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      title: title.trim(),
      category,
      documentDate,
      description: description.trim() || undefined,
      file: selectedFile,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !uploading) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[var(--border-primary)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              Upload Medical Document
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Accepted formats: PDF, JPG, JPEG, PNG (up to 10 MB).
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close upload modal"
            className="rounded-xl px-3 py-2 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
          <div>
            <label className={labelClass}>Document Title *</label>
            <input
              type="text"
              value={title}
              maxLength={120}
              disabled={uploading}
              onChange={(e) => {
                setTitle(e.target.value);
                setFieldErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="e.g. 20-Week Anatomy Ultrasound Scan"
              className={inputClass}
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Category *</label>
              <select
                value={category}
                disabled={uploading}
                onChange={(e) =>
                  setCategory(e.target.value as MedicalRecordCategory)
                }
                className={inputClass}
              >
                {MEDICAL_RECORD_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                {category === 'ultrasound'
                  ? 'Scan Date *'
                  : category === 'blood_test'
                    ? 'Test Date *'
                    : 'Document Date *'}
              </label>
              <input
                type="date"
                value={documentDate}
                max={todayDateKey()}
                disabled={uploading}
                onChange={(e) => {
                  setDocumentDate(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, documentDate: '' }));
                }}
                className={inputClass}
              />
              {fieldErrors.documentDate && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.documentDate}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Notes / Description (optional)</label>
            <textarea
              value={description}
              maxLength={1000}
              rows={2}
              disabled={uploading}
              onChange={(e) => {
                setDescription(e.target.value);
                setFieldErrors((prev) => ({ ...prev, description: '' }));
              }}
              placeholder="Clinic name, doctor note, or brief context..."
              className={`${inputClass} resize-none`}
            />
            <div className="mt-1 flex justify-between text-[10px] text-[var(--text-muted)]">
              <span className="text-rose-600">
                {fieldErrors.description ?? ''}
              </span>
              <span>{description.length}/1000</span>
            </div>
          </div>

          {/* Dropzone */}
          <div>
            <label className={labelClass}>Document File *</label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploading) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-5 text-center transition cursor-pointer ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30'
                  : 'border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="hidden"
                disabled={uploading}
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
              />

              {selectedFile ? (
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 break-all">
                    📄 {selectedFile.name}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {formatFileSize(selectedFile.size)} · Click to replace file
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    Drag & drop your file here, or click to browse
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    PDF, JPG, JPEG, PNG · Max 10 MB
                  </p>
                </div>
              )}
            </div>

            {fieldErrors.file && (
              <p className="mt-1.5 text-xs text-rose-600">{fieldErrors.file}</p>
            )}
          </div>

          {uploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Uploading securely...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {serverError && (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
            >
              {serverError}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-primary)] bg-[var(--bg-card)] px-5 py-4 sm:px-6">
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {uploading ? `Uploading ${uploadProgress}%...` : 'Upload Document'}
          </button>
        </div>
      </form>
    </div>
  );
};
