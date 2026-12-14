import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { testRecordApi } from '../api/testRecord.api';
import { testRequestApi } from '../api/testRequest.api';
import { medicalRecordApi } from '@/features/medicalRecords/api/medicalRecord.api';
import type {
  MedicalRecord,
  MedicalRecordCategory,
  UploadMedicalRecordPayload,
} from '@/features/medicalRecords/types/medicalRecord.types';
import {
  MEDICAL_RECORD_CATEGORY_OPTIONS,
  formatFileSize,
} from '@/features/medicalRecords/utils/medicalRecord.utils';
import { MedicalRecordPreviewModal } from '@/features/medicalRecords/components/MedicalRecordPreviewModal';
import { MedicalRecordUploadModal } from '@/features/medicalRecords/components/MedicalRecordUploadModal';
import { useTestRecords } from '../hooks/useTestRecords';
import type {
  TestBucket,
  TestRecord,
  TestSortOrder,
  TestStatus,
  TestType,
} from '../types/testRecord.types';
import type {
  SubmitTestRequestReportPayload,
  TestRequest,
} from '../types/testRequest.types';
import {
  TEST_STATUS_OPTIONS,
  TEST_TYPE_OPTIONS,
  formatReportSize,
  formatTestDate,
  formatTestTime,
  getTestStatusMeta,
  getTestTypeLabel,
} from '../utils/testRecord.utils';
import {
  TEST_REQUEST_STATUS_META,
  formatRequestDate,
  getRequestCategoryLabel,
  getRequestPriorityMeta,
} from '../utils/testRequest.utils';
import { PatientReportUploadModal } from './PatientReportUploadModal';
import { TestReportPreviewModal } from './TestReportPreviewModal';

type RequestBucketTab = 'pending' | 'submitted' | 'reviewed' | 'cancelled';

const toPreviewMedicalRecords = (reqItem: TestRequest): MedicalRecord[] => {
  const reports =
    reqItem.submittedReports && reqItem.submittedReports.length > 0
      ? reqItem.submittedReports
      : reqItem.submittedReport
        ? [reqItem.submittedReport]
        : [];

  if (reports.length === 0) return [];

  const category: MedicalRecordCategory =
    reqItem.category === 'blood_test'
      ? 'blood_test'
      : reqItem.category === 'ultrasound_scan'
        ? 'ultrasound'
        : 'lab_report';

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

const BUCKET_TABS: { value: TestBucket; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming Tests' },
  { value: 'completed', label: 'Completed & Results' },
  { value: 'all', label: 'All History' },
];

const controlClass =
  'rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500';

export const PatientTestsScansView: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    pagination,
    summary,
    filters,
    loading,
    error,
    loadTests,
    updateFilters,
    clearFilters,
    clearMessages,
  } = useTestRecords();

  const [previewTest, setPreviewTest] = useState<TestRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [requestedTests, setRequestedTests] = useState<TestRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [requestTab, setRequestTab] = useState<RequestBucketTab>('pending');
  const [uploadingRequest, setUploadingRequest] = useState<TestRequest | null>(null);
  const [reportUploading, setReportUploading] = useState(false);
  const [reportUploadProgress, setReportUploadProgress] = useState(0);
  const [reportUploadError, setReportUploadError] = useState<string | null>(null);
  const [requestSuccessMsg, setRequestSuccessMsg] = useState<string | null>(null);
  const [previewMedicalRecord, setPreviewMedicalRecord] =
    useState<MedicalRecord | null>(null);

  // Independently uploaded medical records (not tied to a TestRequest)
  const [independentRecords, setIndependentRecords] = useState<MedicalRecord[]>([]);
  const [independentLoading, setIndependentLoading] = useState(false);
  const [showOtherUploadModal, setShowOtherUploadModal] = useState(false);
  const [otherUploading, setOtherUploading] = useState(false);
  const [otherUploadProgress, setOtherUploadProgress] = useState(0);
  const [otherUploadError, setOtherUploadError] = useState<string | null>(null);

  const loadIndependentRecords = useCallback(async () => {
    setIndependentLoading(true);
    try {
      const res = await medicalRecordApi.getRecords({
        page: 1,
        limit: 12,
        sort: 'upload_newest',
      });
      setIndependentRecords(
        (res.items || []).filter(
          (item) => item.source !== 'test_request' && !item.testRequestId
        )
      );
    } catch {
      /* non-blocking summary strip */
    } finally {
      setIndependentLoading(false);
    }
  }, []);

  const loadTestRequests = useCallback(async () => {
    setRequestsLoading(true);
    setRequestsError(null);
    try {
      const res = await testRequestApi.getRequests({
        page: 1,
        limit: 50,
        sort: 'newest',
      });
      setRequestedTests(res.items || []);
    } catch (err: unknown) {
      const msg =
        (err as AppAxiosError).userFriendlyMessage ||
        'Unable to load doctor-requested investigations right now.';
      setRequestsError(msg);
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTests(filters);
  }, [filters, loadTests]);

  useEffect(() => {
    void loadTestRequests();
    void loadIndependentRecords();
  }, [loadTestRequests, loadIndependentRecords]);

  const handleUploadOtherRecord = async (payload: UploadMedicalRecordPayload) => {
    setOtherUploading(true);
    setOtherUploadProgress(0);
    setOtherUploadError(null);
    try {
      const { message } = await medicalRecordApi.uploadRecord(
        payload,
        setOtherUploadProgress
      );
      setShowOtherUploadModal(false);
      setRequestSuccessMsg(
        message || 'Medical document saved to your personal Medical Records.'
      );
      await loadIndependentRecords();
    } catch (err: unknown) {
      const msg =
        (err as AppAxiosError).userFriendlyMessage ||
        (err as { message?: string })?.message ||
        'Unable to upload medical document.';
      setOtherUploadError(msg);
    } finally {
      setOtherUploading(false);
    }
  };

  const handleUploadRequestedReport = async (
    payload: SubmitTestRequestReportPayload
  ) => {
    if (!uploadingRequest) return;
    setReportUploading(true);
    setReportUploadProgress(0);
    setReportUploadError(null);
    try {
      const { message } = await testRequestApi.submitReport(
        uploadingRequest.id,
        payload,
        setReportUploadProgress
      );
      setUploadingRequest(null);
      setRequestSuccessMsg(
        message || 'Medical report uploaded and submitted to your doctor.'
      );
      setRequestTab('submitted');
      await loadTestRequests();
    } catch (err: unknown) {
      const msg =
        (err as AppAxiosError).userFriendlyMessage ||
        (err as { message?: string })?.message ||
        'Unable to upload report. Please verify the file and try again.';
      setReportUploadError(msg);
    } finally {
      setReportUploading(false);
    }
  };

  const handleDownloadSubmittedReport = async (record: MedicalRecord) => {
    setDownloadError(null);
    try {
      const { blob } = await medicalRecordApi.fetchRecordBlob(
        record.id,
        'download'
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = record.originalFileName || record.fileName || 'report';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const msg =
        (err as AppAxiosError).userFriendlyMessage ||
        'Unable to download submitted report.';
      setDownloadError(msg);
    }
  };

  const requestBuckets = useMemo(() => {
    const pending = requestedTests.filter(
      (r) =>
        r.status === 'REQUESTED' ||
        r.status === 'AWAITING_REPORT' ||
        r.status === 'ADDITIONAL_INFO_REQUIRED'
    );
    const submitted = requestedTests.filter(
      (r) => r.status === 'REPORT_SUBMITTED'
    );
    const reviewed = requestedTests.filter((r) => r.status === 'REVIEWED');
    const cancelled = requestedTests.filter((r) => r.status === 'CANCELLED');
    return { pending, submitted, reviewed, cancelled };
  }, [requestedTests]);

  const visibleRequestedTests = requestBuckets[requestTab];

  const hasActiveFilters = Boolean(
    filters.testType ||
      filters.status ||
      filters.startDate ||
      filters.endDate ||
      filters.sort !== 'newest'
  );

  const handleDownload = async (test: TestRecord) => {
    setDownloadError(null);
    setDownloadingId(test.id);
    try {
      const { blob } = await testRecordApi.fetchReportBlob(
        test.id,
        'attachment'
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download =
        test.report?.originalFileName || test.report?.fileName || 'test-report';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const msg =
        (err as AppAxiosError).userFriendlyMessage ||
        'Unable to download the report right now.';
      setDownloadError(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  const summaryCards = [
    {
      label: 'Total Prescribed',
      value: summary.total,
      accent: 'text-emerald-600 dark:text-emerald-400',
      icon: '🧪',
    },
    {
      label: 'Upcoming Tests',
      value: summary.upcoming,
      accent: 'text-sky-600 dark:text-sky-400',
      icon: '📅',
    },
    {
      label: 'Completed Tests',
      value: summary.completed + summary.resultsAvailable,
      accent: 'text-violet-600 dark:text-violet-400',
      icon: '✅',
    },
    {
      label: 'Results Available',
      value: summary.resultsAvailable,
      accent: 'text-amber-600 dark:text-amber-400',
      icon: '📄',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-2">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)]">
            Tests &amp; Scans
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            View doctor-prescribed lab tests, prenatal scans, preparation instructions, and verified results.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setOtherUploadError(null);
              setOtherUploadProgress(0);
              setShowOtherUploadModal(true);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition shadow-xs cursor-pointer"
          >
            + Upload Other Medical Record
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard/records')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-emerald-400 cursor-pointer"
          >
            <span>📁</span> My Personal Uploads
          </button>
        </div>
      </div>

      {/* Info Banner separating doctor-verified tests from patient uploads */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
        <span className="font-bold">Doctor-Verified Tests &amp; Reminders:</span> Tests scheduled by your doctor automatically appear in your{' '}
        <button
          type="button"
          onClick={() => navigate('/dashboard/schedule')}
          className="font-bold underline cursor-pointer"
        >
          Pregnancy Planner
        </button>{' '}
        with reminders enabled. To upload your own personal copies, use{' '}
        <button
          type="button"
          onClick={() => navigate('/dashboard/records')}
          className="font-bold underline cursor-pointer"
        >
          Medical Records
        </button>
        .
      </div>

      {(downloadError || error) && (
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

      {/* Pending Doctor Investigation Alert */}
      {!requestsLoading &&
        requestedTests.some((r) => r.status === 'REQUESTED') && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <span className="font-bold">Action Needed:</span> You have{' '}
              <strong>
                {requestedTests.filter((r) => r.status === 'REQUESTED').length}
              </strong>{' '}
              doctor-requested investigation
              {requestedTests.filter((r) => r.status === 'REQUESTED').length === 1
                ? ''
                : 's'}{' '}
              awaiting completion. Review instructions and due dates below.
            </span>
          </div>
        )}

      {/* Doctor-Requested Tests & Scans Section */}
      <section className="space-y-4 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-[var(--text-primary)]">
              Requested by Your Doctor ({requestedTests.length})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Upload your lab reports, ultrasound scans, and diagnostic files directly against each doctor request.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadTestRequests()}
            className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer"
          >
            Refresh Orders
          </button>
        </div>

        {requestSuccessMsg && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <span>{requestSuccessMsg}</span>
            <button
              type="button"
              onClick={() => setRequestSuccessMsg(null)}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Segmented Request Status Tabs */}
        <div
          role="tablist"
          aria-label="Filter requested investigations by upload status"
          className="flex flex-wrap gap-2"
        >
          {(
            [
              {
                key: 'pending' as RequestBucketTab,
                label: 'Pending Uploads',
                count: requestBuckets.pending.length,
              },
              {
                key: 'submitted' as RequestBucketTab,
                label: 'Submitted Reports',
                count: requestBuckets.submitted.length,
              },
              {
                key: 'reviewed' as RequestBucketTab,
                label: 'Reviewed Reports',
                count: requestBuckets.reviewed.length,
              },
              {
                key: 'cancelled' as RequestBucketTab,
                label: 'Cancelled Requests',
                count: requestBuckets.cancelled.length,
              },
            ]
          ).map((tab) => {
            const active = requestTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRequestTab(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-[var(--border-primary)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-muted)] text-[var(--text-muted)]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {requestsError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {requestsError}
          </div>
        )}

        {requestsLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4"
              />
            ))}
          </div>
        ) : visibleRequestedTests.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-6 text-center text-xs text-[var(--text-secondary)]">
            {requestTab === 'pending'
              ? 'No investigations currently awaiting report upload.'
              : requestTab === 'submitted'
                ? 'No reports submitted yet.'
                : requestTab === 'reviewed'
                  ? 'No doctor-reviewed investigation reports yet.'
                  : 'No cancelled investigation requests.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibleRequestedTests.map((reqItem) => {
              const statusMeta = TEST_REQUEST_STATUS_META[reqItem.status];
              const priorityMeta = getRequestPriorityMeta(reqItem.priority);
              const previewRecords = toPreviewMedicalRecords(reqItem);
              const canUpload =
                reqItem.status === 'REQUESTED' ||
                reqItem.status === 'AWAITING_REPORT' ||
                reqItem.status === 'ADDITIONAL_INFO_REQUIRED';

              return (
                <article
                  key={reqItem.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {reqItem.testName}
                        </h3>
                        <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                          Ordered by{' '}
                          {reqItem.doctorName
                            ? `Dr. ${reqItem.doctorName}`
                            : 'Your Primary Doctor'}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${statusMeta.badge}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-card)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                        {getRequestCategoryLabel(reqItem.category)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${priorityMeta.badge}`}
                      >
                        {priorityMeta.label} Priority
                      </span>
                      {reqItem.fastingRequired && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                          Fasting Required
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] px-2.5 py-1.5">
                        <span className="block text-[var(--text-muted)]">
                          Requested Date
                        </span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {formatRequestDate(reqItem.requestedDate)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] px-2.5 py-1.5">
                        <span className="block text-[var(--text-muted)]">
                          Recommended Due
                        </span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {formatRequestDate(reqItem.dueDate)}
                        </span>
                      </div>
                    </div>

                    {reqItem.instructions && (
                      <p className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">
                          Instructions:{' '}
                        </strong>
                        {reqItem.instructions}
                      </p>
                    )}

                    {reqItem.notes && (
                      <p className="text-xs text-[var(--text-muted)]">
                        <strong className="text-[var(--text-secondary)]">
                          Doctor Note:{' '}
                        </strong>
                        {reqItem.notes}
                      </p>
                    )}

                    {previewRecords.length > 0 && (
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs space-y-2">
                        <div className="font-bold text-emerald-700 dark:text-emerald-300">
                          Submitted Attachment{previewRecords.length === 1 ? '' : 's'} ({previewRecords.length})
                        </div>
                        <ul className="space-y-1.5">
                          {previewRecords.map((rec) => (
                            <li
                              key={rec.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-primary)] px-2.5 py-1.5"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-[var(--text-primary)]">
                                  {rec.originalFileName}
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  Report Date: {formatRequestDate(rec.documentDate)} ·{' '}
                                  {formatFileSize(rec.fileSize)} · Uploaded{' '}
                                  {formatRequestDate(rec.uploadDate)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setPreviewMedicalRecord(rec)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[11px] font-semibold hover:bg-emerald-600/20 transition cursor-pointer"
                                >
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDownloadSubmittedReport(rec)
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-[var(--border-primary)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
                                >
                                  Download
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                        {previewRecords[0]?.description && (
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Your notes: {previewRecords[0].description}
                          </p>
                        )}
                      </div>
                    )}

                    {reqItem.status === 'ADDITIONAL_INFO_REQUIRED' && (
                      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs space-y-1">
                        <div className="font-bold text-amber-800 dark:text-amber-200">
                          Additional Information / Report Requested by Doctor
                        </div>
                        <p className="text-amber-700 dark:text-amber-300 leading-relaxed">
                          {reqItem.review?.additionalInfoMessage ||
                            'Your doctor requested clearer or additional report pages before finalizing this review.'}
                        </p>
                      </div>
                    )}

                    {reqItem.review?.sharedWithPatient && (
                      <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3.5 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-sky-800 dark:text-sky-200">
                            Doctor Review & Clinical Feedback
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            Reviewed {formatRequestDate(reqItem.review.reviewedAt)} ·{' '}
                            {reqItem.doctorName
                              ? `Dr. ${reqItem.doctorName}`
                              : 'Primary Doctor'}
                          </span>
                        </div>

                        {reqItem.review.clinicalObservations && (
                          <p className="text-[var(--text-secondary)]">
                            <strong className="text-[var(--text-primary)]">
                              Clinical Observations:{' '}
                            </strong>
                            {reqItem.review.clinicalObservations}
                          </p>
                        )}
                        {reqItem.review.findings && (
                          <p className="text-[var(--text-secondary)]">
                            <strong className="text-[var(--text-primary)]">
                              Findings / Comments:{' '}
                            </strong>
                            {reqItem.review.findings}
                          </p>
                        )}
                        {reqItem.review.recommendations && (
                          <p className="text-[var(--text-secondary)]">
                            <strong className="text-[var(--text-primary)]">
                              Recommendations:{' '}
                            </strong>
                            {reqItem.review.recommendations}
                          </p>
                        )}
                        {reqItem.review.additionalInstructions && (
                          <p className="text-[var(--text-secondary)]">
                            <strong className="text-[var(--text-primary)]">
                              Additional Instructions:{' '}
                            </strong>
                            {reqItem.review.additionalInstructions}
                          </p>
                        )}

                        {(reqItem.review.additionalTestsRequired ||
                          reqItem.review.followUpRecommended) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-sky-500/20">
                            <div className="flex flex-wrap gap-1.5">
                              {reqItem.review.additionalTestsRequired && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                  Additional Test Recommended
                                </span>
                              )}
                              {reqItem.review.followUpRecommended && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25">
                                  Follow-up Consultation Recommended
                                </span>
                              )}
                            </div>
                            {reqItem.review.followUpRecommended && (
                              <button
                                type="button"
                                onClick={() => navigate('/dashboard/appointments')}
                                className="text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                              >
                                View Follow-up Appointments →
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {reqItem.status === 'REVIEWED' &&
                      !reqItem.review?.sharedWithPatient && (
                        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                          Report reviewed by{' '}
                          {reqItem.doctorName
                            ? `Dr. ${reqItem.doctorName}`
                            : 'your primary doctor'}
                          . Detailed clinical feedback has not been shared yet.
                        </div>
                      )}

                    {reqItem.status === 'CANCELLED' && reqItem.cancelReason && (
                      <p className="text-xs text-rose-600 dark:text-rose-400">
                        Cancellation reason: {reqItem.cancelReason}
                      </p>
                    )}
                  </div>

                  {/* Card Actions */}
                  {canUpload && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-primary)]/60">
                      <button
                        type="button"
                        onClick={() => {
                          setReportUploadError(null);
                          setReportUploadProgress(0);
                          setUploadingRequest(reqItem);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        {reqItem.status === 'ADDITIONAL_INFO_REQUIRED'
                          ? 'Upload Additional Report'
                          : 'Upload Report'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Independently Uploaded Medical Records Section */}
      <section className="space-y-3 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-[var(--text-primary)]">
              Other Medical Records ({independentRecords.length})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Independent hospital reports, historical blood tests, scans, prescriptions, and discharge summaries not linked to a doctor order.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOtherUploadError(null);
                setOtherUploadProgress(0);
                setShowOtherUploadModal(true);
              }}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
            >
              + Upload Other Medical Record
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/records')}
              className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer"
            >
              View All
            </button>
          </div>
        </div>

        {independentLoading ? (
          <div className="h-20 animate-pulse rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)]" />
        ) : independentRecords.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-5 text-center text-xs text-[var(--text-secondary)]">
            No independently uploaded medical documents yet. Use &ldquo;Upload Other Medical Record&rdquo; to store previous reports or external records.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {independentRecords.slice(0, 6).map((rec) => {
              const catMeta = MEDICAL_RECORD_CATEGORY_OPTIONS.find(
                (opt) => opt.value === rec.category
              );
              return (
                <article
                  key={rec.id}
                  className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-xs font-bold text-[var(--text-primary)]">
                        {rec.title}
                      </h3>
                      <span className="shrink-0 rounded-full bg-slate-500/10 border border-slate-500/20 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        Independent
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {catMeta?.shortLabel || rec.category} ·{' '}
                      {formatRequestDate(rec.documentDate)} ·{' '}
                      {formatFileSize(rec.fileSize)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1.5 border-t border-[var(--border-primary)]/60">
                    <button
                      type="button"
                      onClick={() => setPreviewMedicalRecord(rec)}
                      className="rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownloadSubmittedReport(rec)}
                      className="rounded-lg border border-[var(--border-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] cursor-pointer"
                    >
                      Download
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {card.label}
              </p>
              <span aria-hidden="true">{card.icon}</span>
            </div>
            <p className={`mt-2 text-2xl font-black ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </section>

      {/* Bucket Tabs */}
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter tests by view"
      >
        {BUCKET_TABS.map((tab) => {
          const active = filters.bucket === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                updateFilters({ bucket: tab.value, status: '', page: 1 })
              }
              className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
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

      {/* Filters & List */}
      <section className="space-y-4 rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              Test Type
            </label>
            <select
              value={filters.testType ?? ''}
              onChange={(e) =>
                updateFilters({
                  testType: e.target.value as TestType | '',
                  page: 1,
                })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="">All types</option>
              {TEST_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
              Status
            </label>
            <select
              value={filters.status ?? ''}
              onChange={(e) =>
                updateFilters({
                  status: e.target.value as TestStatus | '',
                  page: 1,
                })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="">All statuses</option>
              {TEST_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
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
                  sort: e.target.value as TestSortOrder,
                  page: 1,
                })
              }
              className={`w-full ${controlClass}`}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/30 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}

        {loading && items.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--text-muted)]">
            Loading your tests and scans...
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-12 px-4 text-center space-y-2">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {hasActiveFilters
                ? 'No tests or scans match your filters'
                : filters.bucket === 'upcoming'
                  ? 'No upcoming tests scheduled'
                  : 'No tests or scans recorded yet'}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Tests, prenatal scans, and lab instructions ordered by your doctor will appear here.
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {items.map((test) => {
              const statusMeta = getTestStatusMeta(test.status);
              const isDownloading = downloadingId === test.id;

              return (
                <li
                  key={test.id}
                  className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[var(--text-primary)]">
                          {test.testName}
                        </h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {getTestTypeLabel(test.testType)}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badge}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                          Doctor Verified
                        </span>
                      </div>

                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        📅 {formatTestDate(test.testDate)} · 🕒{' '}
                        {formatTestTime(test.testTime)} · 🏥 {test.hospitalName}
                        {test.doctorName ? ` · Dr. ${test.doctorName}` : ''}
                      </p>

                      {test.status === 'scheduled' && test.reminder.enabled && (
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          🔔 Reminder scheduled for {formatTestTime(test.reminder.reminderTime)} on {formatTestDate(test.testDate)}
                        </p>
                      )}
                    </div>

                    {test.hasReport && test.report && (
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewTest(test)}
                          className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-emerald-400 cursor-pointer"
                        >
                          View Report
                        </button>
                        <button
                          type="button"
                          disabled={isDownloading}
                          onClick={() => void handleDownload(test)}
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                          {isDownloading
                            ? 'Downloading...'
                            : `Download (${formatReportSize(test.report.fileSize)})`}
                        </button>
                      </div>
                    )}
                  </div>

                  {test.description && (
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {test.description}
                    </p>
                  )}

                  {test.instructions && (
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                      <span className="font-bold">Preparation Instructions:</span>{' '}
                      {test.instructions}
                    </div>
                  )}

                  {test.resultsSummary ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-200">
                      <span className="font-bold">Doctor Results Summary:</span>{' '}
                      {test.resultsSummary}
                    </div>
                  ) : (
                    test.status !== 'cancelled' && (
                      <p className="text-[11px] italic text-[var(--text-muted)]">
                        Results summary not yet available.
                      </p>
                    )
                  )}

                  {test.notes && (
                    <p className="text-xs text-[var(--text-muted)]">
                      <strong>Notes:</strong> {test.notes}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-primary)] pt-3 text-xs">
            <span className="text-[var(--text-secondary)]">
              Page <strong>{pagination.page}</strong> of{' '}
              <strong>{pagination.totalPages}</strong> ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage || loading}
                onClick={() => updateFilters({ page: pagination.page - 1 })}
                className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold disabled:opacity-50 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => updateFilters({ page: pagination.page + 1 })}
                className="rounded-xl border border-[var(--border-primary)] px-3 py-1.5 font-semibold disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {previewTest && (
        <TestReportPreviewModal
          test={previewTest}
          onClose={() => setPreviewTest(null)}
          onDownload={handleDownload}
        />
      )}

      {uploadingRequest && (
        <PatientReportUploadModal
          request={uploadingRequest}
          uploading={reportUploading}
          uploadProgress={reportUploadProgress}
          serverError={reportUploadError}
          onClose={() => {
            if (!reportUploading) {
              setUploadingRequest(null);
              setReportUploadError(null);
            }
          }}
          onSubmit={handleUploadRequestedReport}
        />
      )}

      {previewMedicalRecord && (
        <MedicalRecordPreviewModal
          record={previewMedicalRecord}
          onClose={() => setPreviewMedicalRecord(null)}
          onDownload={(r) => void handleDownloadSubmittedReport(r)}
        />
      )}

      {showOtherUploadModal && (
        <MedicalRecordUploadModal
          defaultCategory="lab_report"
          uploading={otherUploading}
          uploadProgress={otherUploadProgress}
          serverError={otherUploadError}
          onClose={() => {
            if (!otherUploading) {
              setShowOtherUploadModal(false);
              setOtherUploadError(null);
            }
          }}
          onSubmit={handleUploadOtherRecord}
        />
      )}
    </div>
  );
};
