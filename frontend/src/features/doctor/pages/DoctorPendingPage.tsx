import React, { useEffect, useState } from 'react';
import { useDoctor } from '../hooks/useDoctor';
import { useAppSelector } from '@/app/store/hooks';
import { useNavigate } from 'react-router-dom';
import { ThemeToggle } from '@/shared/components/ThemeToggle';
import type { DoctorResubmitDocumentsFormData } from '../types/doctor.types';

type DocFieldKey =
  | 'degreeCertificate'
  | 'registrationCertificate'
  | 'governmentId'
  | 'profileImage';

const STATUS_DISPLAY: Record<
  string,
  { title: string; subtitle: string; badge: string; badgeClass: string }
> = {
  pending: {
    title: 'Application Under Review',
    subtitle:
      'Our admin team is reviewing your application. This page auto-checks your status on refresh.',
    badge: 'Pending Review',
    badgeClass:
      'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300',
  },
  under_review: {
    title: 'Application Under Detailed Review',
    subtitle:
      'An administrator is currently verifying your credentials and uploaded documents.',
    badge: 'Under Review',
    badgeClass: 'bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300',
  },
  more_documents_required: {
    title: 'Additional Documents Required',
    subtitle:
      'Please review the administrator remarks below and upload updated verification documents to resume review.',
    badge: 'More Documents Required',
    badgeClass:
      'bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300',
  },
};

const MAX_DOC_BYTES = 5 * 1024 * 1024;

const DoctorPendingPage: React.FC = () => {
  const {
    application,
    status,
    loading,
    error,
    resubmitDocuments,
    checkStatusAndRedirect,
    clearError,
    logout,
  } = useDoctor();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  const [files, setFiles] = useState<DoctorResubmitDocumentsFormData>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
      return;
    }
    if (user?.role === 'doctor') {
      navigate('/doctor/dashboard', { replace: true });
      return;
    }
    void checkStatusAndRedirect();
  }, [user?.role, navigate, checkStatusAndRedirect]);

  const effectiveStatus = status || application?.status || 'pending';
  const statusMeta = STATUS_DISPLAY[effectiveStatus] || STATUS_DISPLAY.pending;
  const verificationRemarks = application?.verificationRemarks?.trim();
  const needsMoreDocs = effectiveStatus === 'more_documents_required';

  const handleFileSelect = (field: DocFieldKey, file: File | null) => {
    setFormError(null);
    setSuccessMessage(null);
    clearError();

    if (!file) {
      setFiles((prev) => ({ ...prev, [field]: null }));
      return;
    }

    if (file.size > MAX_DOC_BYTES) {
      setFormError('Each uploaded file must be under 5 MB.');
      return;
    }

    if (
      (field === 'degreeCertificate' || field === 'registrationCertificate') &&
      file.type !== 'application/pdf'
    ) {
      setFormError('Degree and registration certificates must be PDF files.');
      return;
    }

    if (
      field === 'governmentId' &&
      !['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'].includes(file.type)
    ) {
      setFormError('Government ID must be a PDF, JPG, or PNG file.');
      return;
    }

    if (
      field === 'profileImage' &&
      !['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)
    ) {
      setFormError('Profile image must be a JPG or PNG file.');
      return;
    }

    setFiles((prev) => ({ ...prev, [field]: file }));
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);
    clearError();

    const hasAnyFile = Boolean(
      files.degreeCertificate ||
        files.registrationCertificate ||
        files.governmentId ||
        files.profileImage
    );

    if (!hasAnyFile) {
      setFormError('Please attach at least one updated document before resubmitting.');
      return;
    }

    const ok = await resubmitDocuments(files);
    if (ok) {
      setFiles({});
      setSuccessMessage(
        'Documents resubmitted successfully. Your application is back under admin review.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center font-sans px-4 sm:px-6 py-10 transition-colors duration-200 relative">
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>

      <div className="bg-[var(--bg-card)] rounded-2xl shadow-sm border border-[var(--border-primary)] p-8 sm:p-10 max-w-lg w-full text-center">
        {loading && !application ? (
          <div className="flex items-center justify-center py-10">
            <svg
              className="animate-spin w-8 h-8 text-emerald-500"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth={4}
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
          </div>
        ) : (
          <>
            <div
              className={`w-20 h-20 rounded-full border-4 flex items-center justify-center mx-auto mb-6 ${
                needsMoreDocs
                  ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
              }`}
            >
              <svg
                className={`w-10 h-10 ${needsMoreDocs ? 'text-orange-500' : 'text-amber-500'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d={
                    needsMoreDocs
                      ? 'M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z'
                      : 'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z'
                  }
                />
              </svg>
            </div>

            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] mb-2">
              {statusMeta.title}
            </h1>
            <p className="text-[var(--text-secondary)] text-sm leading-relaxed mb-6">
              {statusMeta.subtitle}
            </p>

            {/* Admin Remarks Alert when present */}
            {verificationRemarks && (
              <div
                role="alert"
                className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-xl p-4 text-left mb-6"
              >
                <p className="text-xs font-bold text-orange-700 dark:text-orange-300 uppercase tracking-wide mb-1">
                  Admin Verification Remarks
                </p>
                <p className="text-sm text-[var(--text-primary)]">{verificationRemarks}</p>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3.5 text-left text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-5"
              >
                {successMessage}
              </div>
            )}

            {/* Application Summary */}
            {application && (
              <div className="bg-[var(--bg-muted)] rounded-xl p-4 text-left space-y-2 mb-6 border border-[var(--border-primary)]">
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--text-muted)] font-medium">Name</span>
                  <span className="text-[var(--text-primary)] font-semibold">
                    {application.fullName}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--text-muted)] font-medium">Specialization</span>
                  <span className="text-[var(--text-primary)] font-semibold">
                    {application.specialization}
                  </span>
                </div>
                <div className="flex justify-between text-sm items-center">
                  <span className="text-[var(--text-muted)] font-medium">Status</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.badge}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--text-muted)] font-medium">Submitted</span>
                  <span className="text-[var(--text-primary)] font-semibold">
                    {application.createdAt
                      ? new Date(application.createdAt).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
              </div>
            )}

            {/* Document Resubmission Section for more_documents_required */}
            {needsMoreDocs && (
              <form
                onSubmit={handleResubmit}
                className="bg-[var(--bg-surface)] border border-[var(--border-primary)] rounded-xl p-5 text-left space-y-4 mb-6"
              >
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    Resubmit Requested Documents
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Upload replacement files only for the documents requested above. Your application details remain preserved.
                  </p>
                </div>

                {(formError || error) && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
                  >
                    {formError || error}
                  </div>
                )}

                <div className="space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      Degree Certificate (PDF, max 5 MB)
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) =>
                        handleFileSelect('degreeCertificate', e.target.files?.[0] || null)
                      }
                      className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-semibold file:cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      Registration Certificate (PDF, max 5 MB)
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) =>
                        handleFileSelect(
                          'registrationCertificate',
                          e.target.files?.[0] || null
                        )
                      }
                      className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-semibold file:cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      Government ID (PDF, JPG, PNG, max 5 MB)
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,image/jpeg,image/png"
                      onChange={(e) =>
                        handleFileSelect('governmentId', e.target.files?.[0] || null)
                      }
                      className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-semibold file:cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      Profile Photo (JPG, PNG, max 5 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={(e) =>
                        handleFileSelect('profileImage', e.target.files?.[0] || null)
                      }
                      className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-semibold file:cursor-pointer"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                >
                  {loading ? 'Uploading Documents...' : 'Submit Updated Documents'}
                </button>
              </form>
            )}

            {!needsMoreDocs && (
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 rounded-xl px-4 py-3 text-left">
                  <span className="text-lg">📧</span>
                  <p className="text-xs text-[var(--text-secondary)]">
                    You&apos;ll be notified by email once reviewed.
                  </p>
                </div>
                <div className="flex items-center gap-3 bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 rounded-xl px-4 py-3 text-left">
                  <span className="text-lg">🔄</span>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Refresh this page to check your latest status.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void logout()}
              className="w-full py-3 rounded-xl border border-[var(--border-primary)] text-[var(--text-secondary)] font-semibold text-sm hover:border-rose-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
            >
              Logout
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default DoctorPendingPage;
