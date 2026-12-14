import React, { useState } from 'react';
import type { MedicalRecord } from '@/features/medicalRecords/types/medicalRecord.types';
import { formatFileSize } from '@/features/medicalRecords/utils/medicalRecord.utils';
import type {
  ReviewTestRequestPayload,
  TestRequest,
} from '../types/testRequest.types';
import {
  formatRequestDate,
  getRequestCategoryLabel,
} from '../utils/testRequest.utils';

interface DoctorReportReviewModalProps {
  request: TestRequest;
  patientName: string;
  saving?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onPreviewAttachment: (record: MedicalRecord) => void;
  onDownloadAttachment: (record: MedicalRecord) => void;
  onSubmitReview: (
    requestId: string,
    payload: ReviewTestRequestPayload
  ) => Promise<void>;
  onRequestAdditionalTests: (request: TestRequest) => void;
  onScheduleFollowUp: (request: TestRequest) => void;
}

const toAttachmentRecords = (reqItem: TestRequest): MedicalRecord[] => {
  const reports =
    reqItem.submittedReports && reqItem.submittedReports.length > 0
      ? reqItem.submittedReports
      : reqItem.submittedReport
        ? [reqItem.submittedReport]
        : [];

  const category =
    reqItem.category === 'blood_test'
      ? ('blood_test' as const)
      : reqItem.category === 'ultrasound_scan'
        ? ('ultrasound' as const)
        : ('lab_report' as const);

  return reports
    .map((rep, idx) => {
      const recordId =
        rep.medicalRecordId ||
        reqItem.medicalRecordIds?.[idx] ||
        (idx === 0 ? reqItem.medicalRecordId : undefined);
      if (!recordId) return null;
      return {
        id: recordId,
        testRequestId: reqItem.id,
        source: 'test_request' as const,
        title:
          reports.length > 1
            ? `${reqItem.testName} (${idx + 1}/${reports.length})`
            : reqItem.testName,
        category,
        description: rep.patientNotes,
        documentDate: rep.reportDate,
        uploadDate: rep.uploadedAt,
        fileName: rep.fileName,
        originalFileName: rep.originalFileName,
        mimeType: rep.mimeType,
        fileSize: rep.fileSize,
        createdAt: rep.uploadedAt,
        updatedAt: rep.uploadedAt,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
};

export const DoctorReportReviewModal: React.FC<
  DoctorReportReviewModalProps
> = ({
  request,
  patientName,
  saving = false,
  serverError = null,
  onClose,
  onPreviewAttachment,
  onDownloadAttachment,
  onSubmitReview,
  onRequestAdditionalTests,
  onScheduleFollowUp,
}) => {
  const attachments = toAttachmentRecords(request);
  const existingReview = request.review;

  const [action, setAction] = useState<'mark_reviewed' | 'request_additional_info'>(
    existingReview?.reviewStatus === 'additional_info_required'
      ? 'request_additional_info'
      : 'mark_reviewed'
  );
  const [clinicalObservations, setClinicalObservations] = useState(
    existingReview?.clinicalObservations || ''
  );
  const [findings, setFindings] = useState(existingReview?.findings || '');
  const [recommendations, setRecommendations] = useState(
    existingReview?.recommendations || ''
  );
  const [additionalInstructions, setAdditionalInstructions] = useState(
    existingReview?.additionalInstructions || ''
  );
  const [additionalInfoMessage, setAdditionalInfoMessage] = useState(
    existingReview?.additionalInfoMessage || ''
  );
  const [additionalTestsRequired, setAdditionalTestsRequired] = useState(
    Boolean(existingReview?.additionalTestsRequired)
  );
  const [followUpRecommended, setFollowUpRecommended] = useState(
    Boolean(existingReview?.followUpRecommended)
  );
  const [sharedWithPatient, setSharedWithPatient] = useState(
    existingReview ? existingReview.sharedWithPatient : true
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (action === 'request_additional_info') {
      const msg = (additionalInfoMessage || additionalInstructions).trim();
      if (msg.length < 3) {
        setLocalError(
          'Please describe what additional documents or clarification are needed from the patient.'
        );
        return;
      }
    } else if (
      !clinicalObservations.trim() &&
      !findings.trim() &&
      !recommendations.trim() &&
      !additionalInstructions.trim()
    ) {
      setLocalError(
        'Please enter clinical observations, findings, or recommendations before marking as reviewed.'
      );
      return;
    }

    await onSubmitReview(request.id, {
      action,
      clinicalObservations: clinicalObservations.trim() || undefined,
      findings: findings.trim() || undefined,
      recommendations: recommendations.trim() || undefined,
      additionalInstructions: additionalInstructions.trim() || undefined,
      additionalInfoMessage:
        action === 'request_additional_info'
          ? additionalInfoMessage.trim() || undefined
          : undefined,
      additionalTestsRequired,
      followUpRecommended,
      sharedWithPatient,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-7 max-w-3xl w-full shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-primary)] pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Clinical Report Review
            </span>
            <h2 className="text-lg font-black text-[var(--text-primary)] mt-0.5">
              {request.testName} ({getRequestCategoryLabel(request.category)})
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Patient: <strong className="text-[var(--text-primary)]">{patientName}</strong> · Requested {formatRequestDate(request.requestedDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-[var(--text-secondary)] flex items-center justify-center text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Uploaded Report Attachments (Secure Preview & Download) */}
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
              Submitted Report Attachments ({attachments.length})
            </h3>
            <span className="text-[11px] text-[var(--text-muted)]">
              Private authorized viewer
            </span>
          </div>

          {attachments.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No attachments linked to this request.
            </p>
          ) : (
            <ul className="space-y-2">
              {attachments.map((rec) => (
                <li
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[var(--text-primary)] break-all">
                      {rec.originalFileName}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {rec.mimeType === 'application/pdf' ? 'PDF Document' : 'Image'} ·{' '}
                      {formatFileSize(rec.fileSize)} · Report Date{' '}
                      {formatRequestDate(rec.documentDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewAttachment(rec)}
                      className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadAttachment(rec)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] cursor-pointer"
                    >
                      Download
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {attachments[0]?.description && (
            <p className="text-xs text-[var(--text-secondary)]">
              <strong>Patient Upload Note: </strong>
              {attachments[0].description}
            </p>
          )}
        </section>

        {(localError || serverError) && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {localError || serverError}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {/* Review Status Action */}
          <div>
            <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
              Review Outcome *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setAction('mark_reviewed')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  action === 'mark_reviewed'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-[var(--bg-surface)] border-[var(--border-primary)] text-[var(--text-secondary)]'
                }`}
              >
                Mark as Reviewed
              </button>
              <button
                type="button"
                onClick={() => setAction('request_additional_info')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  action === 'request_additional_info'
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-[var(--bg-surface)] border-[var(--border-primary)] text-[var(--text-secondary)]'
                }`}
              >
                Request Additional Information
              </button>
            </div>
          </div>

          {action === 'request_additional_info' && (
            <div>
              <label className="block text-xs font-bold text-orange-600 dark:text-orange-400 mb-1.5">
                Additional Information / Missing Document Request *
              </label>
              <textarea
                rows={2}
                value={additionalInfoMessage}
                onChange={(e) => setAdditionalInfoMessage(e.target.value)}
                placeholder="e.g. Please upload the complete second page containing hemoglobin and ferritin values."
                className="w-full px-3.5 py-2.5 rounded-xl border border-orange-500/40 bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Clinical Observations
              </label>
              <textarea
                rows={3}
                value={clinicalObservations}
                onChange={(e) => setClinicalObservations(e.target.value)}
                placeholder="Enter doctor's clinical observations from the reviewed report..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Findings / Comments
              </label>
              <textarea
                rows={3}
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                placeholder="Document specific lab/scan findings or clinical comments..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Recommendations
              </label>
              <textarea
                rows={2}
                value={recommendations}
                onChange={(e) => setRecommendations(e.target.value)}
                placeholder="e.g. Continue iron supplementation; review diet and hydration."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                Additional Patient Instructions
              </label>
              <textarea
                rows={2}
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="e.g. Bring original films to next antenatal checkup."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Recommendations & Privacy Sharing Toggles */}
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-4 space-y-2.5 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={additionalTestsRequired}
                onChange={(e) => setAdditionalTestsRequired(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="font-semibold text-[var(--text-primary)]">
                Additional investigations or repeat tests are required
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={followUpRecommended}
                onChange={(e) => setFollowUpRecommended(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="font-semibold text-[var(--text-primary)]">
                Follow-up consultation is recommended
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer pt-1 border-t border-[var(--border-primary)]/60">
              <input
                type="checkbox"
                checked={sharedWithPatient}
                onChange={(e) => setSharedWithPatient(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                Share clinical feedback with patient (unchecked saves private doctor-only clinical notes)
              </span>
            </label>
          </div>

          {/* Integrated Quick Follow-up Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRequestAdditionalTests(request)}
              className="px-3.5 py-2 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-500/20 cursor-pointer"
            >
              + Request Additional Tests
            </button>
            <button
              type="button"
              onClick={() => onScheduleFollowUp(request)}
              className="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-500/20 cursor-pointer"
            >
              + Schedule Follow-up Appointment
            </button>
          </div>

          {/* Previous Review History */}
          {request.reviewHistory && request.reviewHistory.length > 0 && (
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-4 space-y-2">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                Review Audit History ({request.reviewHistory.length})
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {[...request.reviewHistory].reverse().map((entry, idx) => (
                  <div
                    key={`${entry.reviewedAt}-${idx}`}
                    className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-2.5 text-[11px] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)] capitalize">
                        {entry.reviewStatus.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {new Date(entry.reviewedAt).toLocaleString('en-IN')} ·{' '}
                        {entry.sharedWithPatient ? 'Shared with patient' : 'Private doctor note'}
                      </span>
                    </div>
                    {entry.additionalInfoMessage && (
                      <p className="text-orange-600 dark:text-orange-400">
                        Requested: {entry.additionalInfoMessage}
                      </p>
                    )}
                    {entry.clinicalObservations && (
                      <p className="text-[var(--text-secondary)]">
                        Observations: {entry.clinicalObservations}
                      </p>
                    )}
                    {entry.recommendations && (
                      <p className="text-[var(--text-secondary)]">
                        Recommendations: {entry.recommendations}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2 border-t border-[var(--border-primary)]">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[var(--border-primary)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 ${
                action === 'request_additional_info'
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {saving
                ? 'Saving...'
                : action === 'request_additional_info'
                  ? 'Send Additional Info Request'
                  : 'Save Review & Update Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
