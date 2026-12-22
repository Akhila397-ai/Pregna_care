import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { notificationApi } from '@/features/notifications/api/notification.api';
import { useDoctor } from '../hooks/useDoctor';
import { doctorApi } from '../api/doctor.api';
import { DoctorSidebar, DoctorNavTab } from '../components/DoctorSidebar';
import { DoctorNavbar } from '../components/DoctorNavbar';
import {
  DoctorCompleteConsultationModal,
  ConsultationCompletionOptions,
} from '../components/DoctorCompleteConsultationModal';
import { DoctorScheduleAppointmentModal } from '../components/DoctorScheduleAppointmentModal';
import type {
  Appointment,
  DoctorPatientConsultationsResponse,
  DoctorPatientMedicalRecordsResponse,
  DoctorPatientProfileOverview,
  DoctorScheduleAppointmentRequest,
  RescheduleAppointmentRequest,
} from '../types/doctor.types';
import { testRecordApi } from '@/features/tests/api/testRecord.api';
import type {
  CreateTestPayload,
  TestRecord,
  UpdateTestPayload,
} from '@/features/tests/types/testRecord.types';
import { testRequestApi } from '@/features/tests/api/testRequest.api';
import type {
  CreateTestRequestOrderPayload,
  ReviewTestRequestPayload,
  TestRequest,
} from '@/features/tests/types/testRequest.types';
import { DoctorTestFormModal } from '@/features/tests/components/DoctorTestFormModal';
import { DoctorTestRequestModal } from '@/features/tests/components/DoctorTestRequestModal';
import { DoctorReportReviewModal } from '@/features/tests/components/DoctorReportReviewModal';
import { TestReportPreviewModal } from '@/features/tests/components/TestReportPreviewModal';
import {
  formatTestDate,
  formatTestTime,
  getTestStatusMeta,
  getTestTypeLabel,
} from '@/features/tests/utils/testRecord.utils';
import {
  TEST_REQUEST_STATUS_META,
  formatRequestDate,
  getRequestCategoryLabel,
  getRequestPriorityMeta,
} from '@/features/tests/utils/testRequest.utils';
import { medicalRecordApi } from '@/features/medicalRecords/api/medicalRecord.api';
import type {
  MedicalRecord,
  MedicalRecordCategory,
} from '@/features/medicalRecords/types/medicalRecord.types';
import { MEDICAL_RECORD_CATEGORY_OPTIONS } from '@/features/medicalRecords/utils/medicalRecord.utils';
import { MedicalRecordPreviewModal } from '@/features/medicalRecords/components/MedicalRecordPreviewModal';
import { careApi } from '@/features/care/api/care.api';
import type {
  ConsultationNote,
  CreateConsultationNotePayload,
  CreatePrescriptionPayload,
  Prescription,
  UpdateConsultationNotePayload,
  UpdatePrescriptionPayload,
} from '@/features/care/types/care.types';
import { PrescriptionDocumentPreviewModal } from '@/features/care/components/PrescriptionDocumentPreviewModal';
import { DoctorConsultationModal } from '@/features/care/components/DoctorConsultationModal';
import { DoctorPrescriptionModal } from '@/features/care/components/DoctorPrescriptionModal';
import { CareTimelinePanel } from '@/features/care/components/CareTimelinePanel';

type PatientChartTab =
  | 'overview'
  | 'appointments'
  | 'tests'
  | 'records'
  | 'consultations'
  | 'prescriptions'
  | 'timeline';

const formatDate = (iso?: string | null): string => {
  if (!iso) return 'Not available';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return 'Not available';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getInitials = (name?: string): string => {
  if (!name) return 'P';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const getAppointmentBadgeClass = (status: Appointment['status']): string => {
  switch (status) {
    case 'pending':
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
    case 'confirmed':
    case 'scheduled':
      return 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20';
    case 'rescheduled':
      return 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20';
    case 'completed':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    case 'cancelled':
    case 'rejected':
      return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20';
    case 'no_show':
    default:
      return 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20';
  }
};

const extractErrorMessage = (err: unknown, fallback: string): string =>
  (err as { userFriendlyMessage?: string; message?: string })
    ?.userFriendlyMessage ||
  (err as { message?: string })?.message ||
  fallback;

const DoctorPatientDashboardPage: React.FC = () => {
  const { patientId = '' } = useParams<{ patientId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { dashboard, logout, fetchDashboard } = useDoctor();

  // Shell & tab state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PatientChartTab>(() => {
    const requestedTab = (location.state as { activeTab?: PatientChartTab } | null)?.activeTab;
    return requestedTab ?? 'overview';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingPrimaryCount, setPendingPrimaryCount] = useState(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  // Banner feedback
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Core overview & sections data
  const [overview, setOverview] = useState<DoctorPatientProfileOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);

  const [tests, setTests] = useState<TestRecord[]>([]);
  const [testRequests, setTestRequests] = useState<TestRequest[]>([]);
  const [loadingTests, setLoadingTests] = useState(false);
  const [testsFilter, setTestsFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [requestStatusFilter, setRequestStatusFilter] = useState<
    | 'all'
    | 'REQUESTED'
    | 'REPORT_SUBMITTED'
    | 'REVIEWED'
    | 'ADDITIONAL_INFO_REQUIRED'
    | 'CANCELLED'
  >('all');

  const [recordsResponse, setRecordsResponse] =
    useState<DoctorPatientMedicalRecordsResponse | null>(null);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [recordCategory, setRecordCategory] = useState<MedicalRecordCategory | ''>('');
  const [recordSearch, setRecordSearch] = useState('');
  const [recordSort, setRecordSort] = useState<'newest' | 'oldest'>('newest');

  const [consultationsData, setConsultationsData] =
    useState<DoctorPatientConsultationsResponse | null>(null);
  const [loadingConsultations, setLoadingConsultations] = useState(false);

  const [timelineRefreshKey, setTimelineRefreshKey] = useState(0);

  // Modals & inline actions
  const [completingAppointment, setCompletingAppointment] =
    useState<Appointment | null>(null);
  const [cancelingAppointment, setCancelingAppointment] =
    useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCanceling, setIsCanceling] = useState(false);

  const [showScheduleAppointmentModal, setShowScheduleAppointmentModal] =
    useState(false);
  const [reschedulingAppointment, setReschedulingAppointment] =
    useState<Appointment | null>(null);
  const [savingAppointment, setSavingAppointment] = useState(false);
  const [appointmentModalError, setAppointmentModalError] = useState<
    string | null
  >(null);
  const [rejectingAppointment, setRejectingAppointment] =
    useState<Appointment | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [respondingAppointmentId, setRespondingAppointmentId] = useState<
    string | null
  >(null);

  const [showTestModal, setShowTestModal] = useState(false);
  const [editingTest, setEditingTest] = useState<TestRecord | null>(null);
  const [savingTest, setSavingTest] = useState(false);
  const [testModalError, setTestModalError] = useState<string | null>(null);
  const [uploadingReportTestId, setUploadingReportTestId] = useState<string | null>(null);

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [savingRequest, setSavingRequest] = useState(false);
  const [requestModalError, setRequestModalError] = useState<string | null>(null);
  const [cancellingRequest, setCancellingRequest] = useState<TestRequest | null>(null);
  const [requestCancelReason, setRequestCancelReason] = useState('');
  const [isCancellingRequest, setIsCancellingRequest] = useState(false);

  const [reviewingRequest, setReviewingRequest] = useState<TestRequest | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewModalError, setReviewModalError] = useState<string | null>(null);

  const [previewTestReport, setPreviewTestReport] = useState<TestRecord | null>(null);
  const [previewMedicalRecord, setPreviewMedicalRecord] =
    useState<MedicalRecord | null>(null);
  const [previewPrescription, setPreviewPrescription] =
    useState<Prescription | null>(null);

  const [showConsultationModal, setShowConsultationModal] = useState(false);
  const [editingConsultation, setEditingConsultation] =
    useState<ConsultationNote | null>(null);
  const [savingConsultation, setSavingConsultation] = useState(false);
  const [consultationModalError, setConsultationModalError] = useState<
    string | null
  >(null);
  const [expandedAuditNoteId, setExpandedAuditNoteId] = useState<string | null>(
    null
  );

  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [editingPrescription, setEditingPrescription] =
    useState<Prescription | null>(null);
  const [rxLinkedConsultationId, setRxLinkedConsultationId] =
    useState<string>('');
  const [savingPrescription, setSavingPrescription] = useState(false);
  const [prescriptionModalError, setPrescriptionModalError] = useState<
    string | null
  >(null);
  const [expandedAuditRxId, setExpandedAuditRxId] = useState<string | null>(
    null
  );

  const [discontinueTarget, setDiscontinueTarget] = useState<{
    prescription: Prescription;
    medicationIndex?: number;
    medicationName?: string;
  } | null>(null);
  const [discontinueReason, setDiscontinueReason] = useState('');
  const [isDiscontinuing, setIsDiscontinuing] = useState(false);

  // Keep shell doctor profile hydrated
  useEffect(() => {
    void fetchDashboard();
    void doctorApi
      .getDoctorPrimaryRequests('pending')
      .then((res) => setPendingPrimaryCount(res.data?.length ?? 0))
      .catch(() => {
        /* non-blocking badge */
      });
    void notificationApi
      .getMyNotifications()
      .then((res) => setUnreadNotificationCount(res.unreadCount ?? 0))
      .catch(() => {
        /* non-blocking badge */
      });
  }, [fetchDashboard]);

  // Reset patient state on patientId switch so Patient A data never leaks into Patient B
  useEffect(() => {
    setOverview(null);
    setOverviewError(null);
    setAppointments([]);
    setTests([]);
    setTestRequests([]);
    setRecordsResponse(null);
    setConsultationsData(null);
    setTimelineRefreshKey(0);
    setFeedbackMessage(null);
    setActionError(null);
    setActiveTab('overview');
  }, [patientId]);

  const showToast = (msg: string) => {
    setFeedbackMessage(msg);
    setActionError(null);
    window.setTimeout(() => setFeedbackMessage(null), 4000);
  };

  const loadOverview = useCallback(async () => {
    if (!patientId) return;
    setLoadingOverview(true);
    setOverviewError(null);
    try {
      const res = await doctorApi.getMyPatientOverview(patientId);
      setOverview(res.data);
    } catch (err: unknown) {
      setOverviewError(
        extractErrorMessage(
          err,
          'Unable to access this patient chart. Verify an active primary doctor relationship exists.'
        )
      );
    } finally {
      setLoadingOverview(false);
    }
  }, [patientId]);

  const loadAppointments = useCallback(async () => {
    if (!patientId) return;
    setLoadingAppointments(true);
    try {
      const res = await doctorApi.getMyPatientAppointments(patientId);
      setAppointments(res.data || []);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Failed to load patient appointments.'));
    } finally {
      setLoadingAppointments(false);
    }
  }, [patientId]);

  const loadTests = useCallback(async () => {
    if (!patientId) return;
    setLoadingTests(true);
    try {
      const [recordsRes, requestsRes] = await Promise.all([
        testRecordApi.getTests({
          page: 1,
          limit: 50,
          bucket: 'all',
          sort: 'newest',
          patientId,
        }),
        testRequestApi.getRequests({
          page: 1,
          limit: 50,
          sort: 'newest',
          patientId,
        }),
      ]);
      setTests(recordsRes.items || []);
      setTestRequests(requestsRes.items || []);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Failed to load tests and scans.'));
    } finally {
      setLoadingTests(false);
    }
  }, [patientId]);

  const loadMedicalRecords = useCallback(async () => {
    if (!patientId) return;
    setLoadingRecords(true);
    try {
      const res = await doctorApi.getMyPatientMedicalRecords(patientId, {
        page: 1,
        limit: 30,
        category: recordCategory || undefined,
        search: recordSearch.trim() || undefined,
        sort: recordSort,
      });
      setRecordsResponse(res.data);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Failed to load medical records.'));
    } finally {
      setLoadingRecords(false);
    }
  }, [patientId, recordCategory, recordSearch, recordSort]);

  const loadConsultations = useCallback(async () => {
    if (!patientId) return;
    setLoadingConsultations(true);
    try {
      const res = await doctorApi.getMyPatientConsultations(patientId);
      setConsultationsData(res.data);
    } catch (err: unknown) {
      setActionError(
        extractErrorMessage(err, 'Failed to load consultations and prescriptions.')
      );
    } finally {
      setLoadingConsultations(false);
    }
  }, [patientId]);

  const loadTimeline = useCallback(() => {
    setTimelineRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!overview) return;
    if (activeTab === 'appointments') void loadAppointments();
    if (activeTab === 'tests') void loadTests();
    if (activeTab === 'records') void loadMedicalRecords();
    if (activeTab === 'consultations' || activeTab === 'prescriptions') {
      void loadConsultations();
    }
  }, [
    activeTab,
    overview,
    loadAppointments,
    loadTests,
    loadMedicalRecords,
    loadConsultations,
  ]);

  const handleSidebarNavigation = (tab: DoctorNavTab) => {
    setIsSidebarOpen(false);
    navigate('/doctor/dashboard', { state: { activeTab: tab } });
  };

  // Appointment completion & cancellation
  const handleSaveConsultation = async (
    appointmentId: string,
    consultationNotes: string,
    prescription: string,
    options?: ConsultationCompletionOptions
  ) => {
    const res = await doctorApi.completeAppointment(appointmentId, {
      consultationNotes,
      prescription,
      consultationVisibility: options?.consultationVisibility,
      prescriptionVisibility: options?.prescriptionVisibility,
    });
    if (options?.saveStructuredCareNote && consultationNotes.trim() && overview) {
      try {
        await careApi.createConsultationNote({
          patientId: overview.patient.patientId,
          appointmentId,
          consultationDate: res.data.appointmentDate,
          summary: consultationNotes.trim(),
          patientInstructions: prescription.trim() || undefined,
          visibility: options.consultationVisibility,
        });
      } catch {
        /* appointment itself succeeded */
      }
    }
    setCompletingAppointment(null);
    showToast('Consultation completed and patient chart updated.');
    await Promise.all([loadAppointments(), loadOverview()]);
  };

  const handleCancelAppointment = async () => {
    if (!cancelingAppointment) return;
    setIsCanceling(true);
    try {
      await doctorApi.cancelAppointment(cancelingAppointment.id, {
        cancelReason: cancelReason.trim() || undefined,
      });
      setCancelingAppointment(null);
      setCancelReason('');
      showToast('Appointment cancelled.');
      await Promise.all([loadAppointments(), loadOverview()]);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Unable to cancel appointment.'));
    } finally {
      setIsCanceling(false);
    }
  };

  const handleScheduleDoctorAppointment = async (
    payload: DoctorScheduleAppointmentRequest
  ) => {
    setSavingAppointment(true);
    setAppointmentModalError(null);
    try {
      await doctorApi.scheduleDoctorAppointment(payload);
      setShowScheduleAppointmentModal(false);
      showToast('Appointment scheduled for patient.');
      await Promise.all([loadAppointments(), loadOverview()]);
    } catch (err: unknown) {
      setAppointmentModalError(
        extractErrorMessage(err, 'Unable to schedule appointment.')
      );
    } finally {
      setSavingAppointment(false);
    }
  };

  const handleRescheduleAppointment = async (
    appointmentId: string,
    payload: RescheduleAppointmentRequest
  ) => {
    setSavingAppointment(true);
    setAppointmentModalError(null);
    try {
      await doctorApi.rescheduleAppointment(appointmentId, payload);
      setReschedulingAppointment(null);
      showToast('Appointment rescheduled and previous details archived in history.');
      await Promise.all([loadAppointments(), loadOverview()]);
    } catch (err: unknown) {
      setAppointmentModalError(
        extractErrorMessage(err, 'Unable to reschedule appointment.')
      );
    } finally {
      setSavingAppointment(false);
    }
  };

  const handleRespondAppointmentRequest = async (
    appointmentId: string,
    action: 'accept' | 'reject',
    reasonText?: string
  ) => {
    setRespondingAppointmentId(appointmentId);
    try {
      await doctorApi.respondToAppointmentRequest(appointmentId, {
        action,
        rejectionReason: reasonText?.trim() || undefined,
      });
      setRejectingAppointment(null);
      setRejectionReason('');
      showToast(
        action === 'accept'
          ? 'Appointment request confirmed.'
          : 'Appointment request declined.'
      );
      await Promise.all([loadAppointments(), loadOverview()]);
    } catch (err: unknown) {
      setActionError(
        extractErrorMessage(err, 'Unable to process appointment request.')
      );
    } finally {
      setRespondingAppointmentId(null);
    }
  };

  // Test order / update / report upload / download
  const handleCreateTest = async (payload: CreateTestPayload) => {
    setSavingTest(true);
    setTestModalError(null);
    try {
      await testRecordApi.createTest(payload);
      setShowTestModal(false);
      setEditingTest(null);
      showToast('Test / scan scheduled for patient.');
      await Promise.all([loadTests(), loadOverview()]);
    } catch (err: unknown) {
      setTestModalError(extractErrorMessage(err, 'Unable to schedule test.'));
    } finally {
      setSavingTest(false);
    }
  };

  const handleUpdateTest = async (testId: string, payload: UpdateTestPayload) => {
    setSavingTest(true);
    setTestModalError(null);
    try {
      await testRecordApi.updateTest(testId, payload);
      setShowTestModal(false);
      setEditingTest(null);
      showToast('Test / scan updated.');
      await Promise.all([loadTests(), loadOverview()]);
    } catch (err: unknown) {
      setTestModalError(extractErrorMessage(err, 'Unable to update test.'));
    } finally {
      setSavingTest(false);
    }
  };

  const handleUploadTestReport = async (testId: string, file: File) => {
    setUploadingReportTestId(testId);
    setActionError(null);
    try {
      await testRecordApi.uploadReport(testId, file);
      showToast('Test report uploaded securely.');
      await Promise.all([loadTests(), loadOverview()]);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Failed to upload test report.'));
    } finally {
      setUploadingReportTestId(null);
    }
  };

  const handleSubmitTestRequestOrder = async (
    payload: CreateTestRequestOrderPayload
  ) => {
    setSavingRequest(true);
    setRequestModalError(null);
    try {
      const { data } = await testRequestApi.createOrder(payload);
      setShowRequestModal(false);
      const count = data.requests.length;
      const pushNote = data.notified
        ? ' Patient notified via browser push.'
        : ' Visible immediately in the patient Tests & Scans section.';
      showToast(
        `${count} investigation request${count === 1 ? '' : 's'} saved.${pushNote}`
      );
      await Promise.all([loadTests(), loadOverview()]);
    } catch (err: unknown) {
      setRequestModalError(
        extractErrorMessage(err, 'Unable to submit investigation request.')
      );
    } finally {
      setSavingRequest(false);
    }
  };

  const handleConfirmCancelTestRequest = async () => {
    if (!cancellingRequest) return;
    setIsCancellingRequest(true);
    setActionError(null);
    try {
      await testRequestApi.cancelRequest(
        cancellingRequest.id,
        requestCancelReason.trim() || undefined
      );
      setCancellingRequest(null);
      setRequestCancelReason('');
      showToast('Investigation request cancelled.');
      await Promise.all([loadTests(), loadOverview()]);
    } catch (err: unknown) {
      setActionError(
        extractErrorMessage(err, 'Unable to cancel investigation request.')
      );
    } finally {
      setIsCancellingRequest(false);
    }
  };

  const handleSubmitReportReview = async (
    requestId: string,
    payload: ReviewTestRequestPayload
  ) => {
    setSavingReview(true);
    setReviewModalError(null);
    try {
      const res = await testRequestApi.reviewRequest(requestId, payload);
      setReviewingRequest(null);
      showToast(
        res.message ||
        (payload.action === 'request_additional_info'
          ? 'Requested additional report information from patient.'
          : 'Medical report review saved successfully.')
      );
      await Promise.all([loadTests(), loadOverview(), loadTimeline()]);
    } catch (err: unknown) {
      setReviewModalError(
        extractErrorMessage(err, 'Unable to save clinical report review.')
      );
    } finally {
      setSavingReview(false);
    }
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTestReport = async (test: TestRecord) => {
    try {
      const { blob } = await testRecordApi.fetchReportBlob(test.id, 'attachment');
      triggerBlobDownload(blob, test.report?.originalFileName || `${test.testName}.pdf`);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Unable to download test report.'));
    }
  };

  const handleDownloadMedicalRecord = async (record: MedicalRecord) => {
    try {
      const { blob } = await medicalRecordApi.fetchRecordBlob(record.id, 'download');
      triggerBlobDownload(blob, record.originalFileName || `${record.title}.pdf`);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Unable to download medical record.'));
    }
  };

  const handleDownloadPrescriptionDoc = async (rx: Prescription) => {
    try {
      const { blob, fileName } = await careApi.fetchDoctorPrescriptionDocBlob(
        rx.id,
        'attachment'
      );
      triggerBlobDownload(
        blob,
        fileName || rx.document?.originalFileName || 'prescription.pdf'
      );
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Unable to download prescription file.'));
    }
  };

  const handleShareConsultation = async (noteId: string) => {
    try {
      await careApi.shareConsultationNote(noteId);
      showToast('Consultation note shared with patient.');
      await loadConsultations();
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Unable to share consultation note.'));
    }
  };

  const handleSharePrescription = async (rxId: string) => {
    try {
      await careApi.sharePrescription(rxId);
      showToast('Prescription shared with patient.');
      await Promise.all([loadConsultations(), loadOverview()]);
    } catch (err: unknown) {
      setActionError(extractErrorMessage(err, 'Unable to share prescription.'));
    }
  };

  const handleShareFollowUp = async (followUpId: string) => {
    try {
      await careApi.shareFollowUp(followUpId);
      showToast('Follow-up recommendation shared with patient.');
      await loadConsultations();
    } catch (err: unknown) {
      setActionError(
        extractErrorMessage(err, 'Unable to share follow-up recommendation.')
      );
    }
  };

  const handleSaveConsultationRecord = async (
    payload: CreateConsultationNotePayload | UpdateConsultationNotePayload,
    consultationId?: string
  ) => {
    setSavingConsultation(true);
    setConsultationModalError(null);
    try {
      if (consultationId) {
        await careApi.updateConsultationNote(
          consultationId,
          payload as UpdateConsultationNotePayload
        );
        showToast('Consultation record updated and logged in audit history.');
      } else {
        await careApi.createConsultationNote(
          payload as CreateConsultationNotePayload
        );
        showToast('Consultation documented successfully.');
      }
      setShowConsultationModal(false);
      setEditingConsultation(null);
      await Promise.all([loadConsultations(), loadOverview(), loadTimeline()]);
    } catch (err: unknown) {
      setConsultationModalError(
        extractErrorMessage(err, 'Unable to save consultation record.')
      );
    } finally {
      setSavingConsultation(false);
    }
  };

  const handleSavePrescription = async (
    payload: CreatePrescriptionPayload | UpdatePrescriptionPayload,
    prescriptionId?: string
  ) => {
    setSavingPrescription(true);
    setPrescriptionModalError(null);
    try {
      if (prescriptionId) {
        await careApi.updatePrescription(
          prescriptionId,
          payload as UpdatePrescriptionPayload
        );
        showToast('Prescription updated and recorded in audit history.');
      } else {
        await careApi.createPrescription(
          payload as CreatePrescriptionPayload
        );
        showToast('Prescription created successfully.');
      }
      setShowPrescriptionModal(false);
      setEditingPrescription(null);
      setRxLinkedConsultationId('');
      await Promise.all([loadConsultations(), loadOverview(), loadTimeline()]);
    } catch (err: unknown) {
      setPrescriptionModalError(
        extractErrorMessage(err, 'Unable to save prescription.')
      );
    } finally {
      setSavingPrescription(false);
    }
  };

  const handleConfirmDiscontinuePrescription = async () => {
    if (!discontinueTarget || !discontinueReason.trim()) return;
    setIsDiscontinuing(true);
    setActionError(null);
    try {
      await careApi.discontinuePrescription(discontinueTarget.prescription.id, {
        medicationIndex: discontinueTarget.medicationIndex,
        reason: discontinueReason.trim(),
      });
      setDiscontinueTarget(null);
      setDiscontinueReason('');
      showToast('Medication discontinuation recorded in audit history.');
      await Promise.all([loadConsultations(), loadOverview(), loadTimeline()]);
    } catch (err: unknown) {
      setActionError(
        extractErrorMessage(err, 'Unable to discontinue medication.')
      );
    } finally {
      setIsDiscontinuing(false);
    }
  };

  // Derived filtered slices
  const q = searchQuery.trim().toLowerCase();

  const { pendingAppointments, upcomingAppointments, previousAppointments } = useMemo(() => {
    const filtered = q
      ? appointments.filter(
        (a) =>
          (a.reason || '').toLowerCase().includes(q) ||
          (a.followUpInstructions || '').toLowerCase().includes(q) ||
          (a.consultationNotes || '').toLowerCase().includes(q) ||
          (a.appointmentType || '').toLowerCase().includes(q)
      )
      : appointments;

    return {
      pendingAppointments: filtered.filter((a) => a.status === 'pending'),
      upcomingAppointments: filtered.filter(
        (a) =>
          a.status === 'scheduled' ||
          a.status === 'confirmed' ||
          a.status === 'rescheduled'
      ),
      previousAppointments: filtered.filter(
        (a) =>
          a.status === 'completed' ||
          a.status === 'cancelled' ||
          a.status === 'rejected' ||
          a.status === 'no_show'
      ),
    };
  }, [appointments, q]);

  const filteredTestRequests = useMemo(() => {
    return testRequests.filter((reqItem) => {
      if (requestStatusFilter !== 'all') {
        if (requestStatusFilter === 'REQUESTED') {
          if (
            reqItem.status !== 'REQUESTED' &&
            reqItem.status !== 'AWAITING_REPORT'
          ) {
            return false;
          }
        } else if (reqItem.status !== requestStatusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        reqItem.testName.toLowerCase().includes(q) ||
        getRequestCategoryLabel(reqItem.category).toLowerCase().includes(q) ||
        (reqItem.instructions || '').toLowerCase().includes(q) ||
        (reqItem.notes || '').toLowerCase().includes(q)
      );
    });
  }, [testRequests, requestStatusFilter, q]);

  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      if (testsFilter === 'upcoming' && t.status !== 'scheduled') return false;
      if (
        testsFilter === 'completed' &&
        t.status !== 'completed' &&
        t.status !== 'results_available'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        t.testName.toLowerCase().includes(q) ||
        t.hospitalName.toLowerCase().includes(q) ||
        (t.resultsSummary || '').toLowerCase().includes(q)
      );
    });
  }, [tests, testsFilter, q]);

  const patient = overview?.patient;
  const stats = overview?.stats;
  const displayName = patient?.fullName || patient?.name || 'Patient';

  const chartTabs: Array<{ id: PatientChartTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    {
      id: 'appointments',
      label: 'Appointments',
      count: stats?.totalAppointments,
    },
    {
      id: 'tests',
      label: 'Tests & Scans',
      count: stats ? stats.pendingTests + stats.completedTests : undefined,
    },
    {
      id: 'records',
      label: 'Medical Records',
      count: patient?.shareMedicalRecordsConsent ? stats?.sharedMedicalRecords : undefined,
    },
    {
      id: 'consultations',
      label: 'Consultations',
      count: stats?.completedConsultations,
    },
    {
      id: 'prescriptions',
      label: 'Prescriptions',
      count: stats?.activePrescriptions,
    },
    { id: 'timeline', label: 'Care Timeline' },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans transition-colors duration-200">
      <DoctorSidebar
        isOpen={isSidebarOpen}
        activeTab="patients"
        onSelectTab={handleSidebarNavigation}
        onClose={() => setIsSidebarOpen(false)}
        dashboard={dashboard}
        pendingPrimaryCount={pendingPrimaryCount}
        unreadNotificationCount={unreadNotificationCount}
        onLogout={logout}
      />

      {/* Main Layout Wrapper (shifted right on desktop to clear fixed w-64 sidebar) */}
      <div className="lg:pl-64 flex flex-col min-h-screen justify-between min-w-0">
        <DoctorNavbar
          onOpenSidebar={() => setIsSidebarOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          notificationCount={unreadNotificationCount}
          onOpenNotifications={() => handleSidebarNavigation('notifications')}
          dashboard={dashboard}
          onLogout={logout}
        />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full flex-1 space-y-6 min-w-0">
          {/* Top Breadcrumb Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                navigate('/doctor/dashboard', { state: { activeTab: 'patients' } })
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer shrink-0"
            >
              <span>← Back to My Patients</span>
            </button>

            {patient && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAppointmentModalError(null);
                    setShowScheduleAppointmentModal(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition shadow-xs cursor-pointer shrink-0"
                >
                  + Schedule Appointment / Follow-up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRequestModalError(null);
                    setShowRequestModal(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-xs cursor-pointer shrink-0"
                >
                  + Order Test / Scan
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate('/doctor/dashboard', {
                      state: { activeTab: 'care', selectedCarePatientId: patient.patientId },
                    })
                  }
                  className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-muted)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer shrink-0"
                >
                  Manage Care & Rx
                </button>
              </div>
            )}
          </div>

          {/* Alerts / Feedback */}
          {feedbackMessage && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                className="text-xs underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
          {actionError && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-between">
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-xs underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Overview Loading Skeleton */}
          {loadingOverview && (
            <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 space-y-5 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-[var(--bg-muted)]" />
                <div className="space-y-2 flex-1">
                  <div className="h-5 w-48 rounded bg-[var(--bg-muted)]" />
                  <div className="h-3.5 w-72 rounded bg-[var(--bg-muted)]" />
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-16 rounded-2xl bg-[var(--bg-muted)]" />
                ))}
              </div>
            </div>
          )}

          {/* Access Denied / Error State */}
          {!loadingOverview && overviewError && (
            <div className="bg-[var(--bg-card)] border border-rose-500/30 rounded-3xl p-10 text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                Patient Dashboard Unavailable
              </h2>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                {overviewError}
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate('/doctor/dashboard', { state: { activeTab: 'patients' } })
                }
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
              >
                Return to My Patients
              </button>
            </div>
          )}

          {/* Loaded Patient Header & Tabs */}
          {!loadingOverview && overview && patient && (
            <>
              {/* Patient Header Card */}
              <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5 min-w-0">
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5 min-w-0">
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    {patient.profileImage ? (
                      <img
                        src={patient.profileImage}
                        alt={displayName}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-[var(--border-primary)] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-xs">
                        {getInitials(displayName)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight break-words">
                          {displayName}
                        </h1>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active Primary Care
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                        {patient.email && (
                          <span className="break-all">{patient.email}</span>
                        )}
                        {patient.phone && <span>{patient.phone}</span>}
                        {patient.connectedAt && (
                          <span>Connected {formatDate(patient.connectedAt)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pregnancy Highlights */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full xl:w-auto xl:min-w-[390px] xl:shrink-0">
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] px-4 py-3 min-w-0">
                      <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                        Pregnancy Week
                      </span>
                      <span className="mt-0.5 block text-sm font-extrabold text-[var(--text-primary)]">
                        {!patient.sharePregnancyDetails
                          ? 'Restricted'
                          : patient.pregnancyWeek !== undefined
                            ? `Week ${patient.pregnancyWeek}${patient.pregnancyDay !== undefined
                              ? ` + ${patient.pregnancyDay}d`
                              : ''
                            }`
                            : 'Not set'}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] px-4 py-3 min-w-0">
                      <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                        Trimester
                      </span>
                      <span className="mt-0.5 block text-sm font-extrabold text-rose-600 dark:text-rose-400">
                        {!patient.sharePregnancyDetails
                          ? 'Restricted'
                          : patient.trimester
                            ? `Trimester ${patient.trimester}`
                            : 'Not set'}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] px-4 py-3 min-w-0">
                      <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                        Estimated Due Date
                      </span>
                      <span className="mt-0.5 block text-sm font-extrabold text-[var(--text-primary)]">
                        {!patient.sharePregnancyDetails
                          ? 'Restricted'
                          : formatDate(patient.edd)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section Tabs */}
                <div
                  role="tablist"
                  aria-label="Patient chart sections"
                  className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-3 border-t border-[var(--border-primary)]/70 w-full min-w-0"
                >
                  {chartTabs.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${active
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] border border-[var(--border-primary)]'
                          }`}
                      >
                        <span>{tab.label}</span>
                        {typeof tab.count === 'number' && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active
                              ? 'bg-white/20 text-white'
                              : 'bg-[var(--bg-muted)] text-[var(--text-muted)]'
                              }`}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* ── TAB A: OVERVIEW ────────────────────────────────── */}
              {activeTab === 'overview' && stats && (
                <div className="space-y-6">
                  {/* Metrics strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[
                      {
                        label: 'Upcoming Appointments',
                        value: stats.upcomingAppointments,
                        sub: `${stats.totalAppointments} total booked`,
                      },
                      {
                        label: 'Pending Tests & Scans',
                        value: stats.pendingTests,
                        sub: `${stats.completedTests} completed / results ready`,
                      },
                      {
                        label: 'Shared Medical Records',
                        value: patient.shareMedicalRecordsConsent
                          ? stats.sharedMedicalRecords
                          : 'Restricted',
                        sub: patient.shareMedicalRecordsConsent
                          ? 'Uploaded by patient'
                          : 'Consent not enabled',
                      },
                      {
                        label: 'Active Rx & Follow-Ups',
                        value: `${stats.activePrescriptions} / ${stats.openFollowUps}`,
                        sub: `${stats.completedConsultations} completed consultations`,
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 min-w-0 flex flex-col justify-between"
                      >
                        <span className="text-xs font-semibold text-[var(--text-muted)]">
                          {card.label}
                        </span>
                        <div className="mt-1.5 text-2xl font-extrabold text-[var(--text-primary)]">
                          {card.value}
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                          {card.sub}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {/* Patient Profile Information */}
                    <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 sm:p-6 space-y-4 min-w-0">
                      <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                        Patient Information
                      </h2>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                          <dt className="text-[var(--text-muted)]">Full Name</dt>
                          <dd className="mt-1 font-bold text-[var(--text-primary)] break-words">
                            {displayName}
                          </dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                          <dt className="text-[var(--text-muted)]">Email Address</dt>
                          <dd className="mt-1 font-bold text-[var(--text-primary)] break-all">
                            {patient.email || 'Not provided'}
                          </dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                          <dt className="text-[var(--text-muted)]">Phone</dt>
                          <dd className="mt-1 font-bold text-[var(--text-primary)] break-words">
                            {patient.phone || 'Not provided'}
                          </dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                          <dt className="text-[var(--text-muted)]">Emergency Contacts</dt>
                          <dd className="mt-1 font-bold text-[var(--text-primary)]">
                            {patient.emergencyContactsCount} configured
                          </dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                          <dt className="text-[var(--text-muted)]">Primary Care Connected</dt>
                          <dd className="mt-1 font-bold text-[var(--text-primary)]">
                            {formatDate(patient.connectedAt)}
                          </dd>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                          <dt className="text-[var(--text-muted)]">Last Consultation</dt>
                          <dd className="mt-1 font-bold text-[var(--text-primary)]">
                            {formatDate(patient.lastConsultationDate)}
                          </dd>
                        </div>
                      </dl>
                    </section>

                    {/* Pregnancy & Consent Details */}
                    <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 sm:p-6 space-y-4 min-w-0">
                      <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                        Pregnancy Progress & Consent
                      </h2>

                      {!patient.sharePregnancyDetails ? (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
                          Patient has disabled gestational timeline sharing under their Primary Doctor privacy settings.
                        </div>
                      ) : (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                            <dt className="text-[var(--text-muted)]">Gestational Age</dt>
                            <dd className="mt-1 font-bold text-[var(--text-primary)]">
                              {patient.pregnancyWeek !== undefined
                                ? `Week ${patient.pregnancyWeek} + ${patient.pregnancyDay ?? 0} days`
                                : 'Not configured'}
                            </dd>
                          </div>
                          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                            <dt className="text-[var(--text-muted)]">Current Trimester</dt>
                            <dd className="mt-1 font-bold text-[var(--text-primary)]">
                              {patient.trimester
                                ? `Trimester ${patient.trimester}`
                                : 'Not configured'}
                            </dd>
                          </div>
                          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                            <dt className="text-[var(--text-muted)]">LMP Date</dt>
                            <dd className="mt-1 font-bold text-[var(--text-primary)]">
                              {formatDate(patient.lmpDate)}
                            </dd>
                          </div>
                          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                            <dt className="text-[var(--text-muted)]">EDD (Due Date)</dt>
                            <dd className="mt-1 font-bold text-[var(--text-primary)]">
                              {formatDate(patient.edd)}
                            </dd>
                          </div>
                          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                            <dt className="text-[var(--text-muted)]">Tracking Mode</dt>
                            <dd className="mt-1 font-bold text-[var(--text-primary)] capitalize">
                              {patient.onboardingType || 'Standard'}
                            </dd>
                          </div>
                          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] min-w-0">
                            <dt className="text-[var(--text-muted)]">Cycle / Period Length</dt>
                            <dd className="mt-1 font-bold text-[var(--text-primary)]">
                              {patient.cycleLength
                                ? `${patient.cycleLength}d / ${patient.periodLength ?? '—'}d`
                                : 'Not recorded'}
                            </dd>
                          </div>
                        </dl>
                      )}

                      <div className="flex flex-wrap gap-2 pt-2">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${patient.sharePregnancyDetails
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                            : 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20'
                            }`}
                        >
                          Pregnancy Sharing:{' '}
                          {patient.sharePregnancyDetails ? 'Allowed' : 'Restricted'}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${patient.shareMedicalRecordsConsent
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                            : 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20'
                            }`}
                        >
                          Medical Records Consent:{' '}
                          {patient.shareMedicalRecordsConsent ? 'Granted' : 'Restricted'}
                        </span>
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {/* ── TAB B: APPOINTMENTS ────────────────────────────── */}
              {activeTab === 'appointments' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4">
                    <div>
                      <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                        Appointments & Follow-up Scheduling
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Manage patient consultation requests, schedule antenatal visits, and share clinical instructions.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppointmentModalError(null);
                        setShowScheduleAppointmentModal(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                    >
                      + Schedule Appointment / Follow-up
                    </button>
                  </div>

                  {loadingAppointments ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                      Loading patient appointments...
                    </div>
                  ) : appointments.length === 0 ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
                      No appointments recorded with this patient yet. Use &ldquo;Schedule Appointment / Follow-up&rdquo; above to arrange the next checkup.
                    </div>
                  ) : (
                    <>
                      {/* Pending Patient Requests */}
                      {pendingAppointments.length > 0 && (
                        <section className="space-y-3">
                          <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            Pending Patient Requests ({pendingAppointments.length})
                          </h2>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {pendingAppointments.map((apt) => (
                              <div
                                key={apt.id}
                                className="bg-[var(--bg-card)] border border-amber-500/30 rounded-2xl p-5 space-y-3"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-bold text-[var(--text-primary)]">
                                      {formatDate(apt.appointmentDate)} · {apt.timeSlot}
                                    </p>
                                    <p className="text-xs text-[var(--text-secondary)] capitalize mt-0.5">
                                      {(apt.appointmentType || 'consultation').replace(/_/g, ' ')} ·{' '}
                                      {apt.consultationMode === 'online'
                                        ? 'Online Video'
                                        : 'In-Person Clinic'}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${getAppointmentBadgeClass(apt.status)}`}
                                  >
                                    Pending Confirmation
                                  </span>
                                </div>
                                {apt.reason && (
                                  <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] rounded-xl p-3 border border-[var(--border-primary)]">
                                    Patient Concern: {apt.reason}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    disabled={respondingAppointmentId === apt.id}
                                    onClick={() =>
                                      void handleRespondAppointmentRequest(apt.id, 'accept')
                                    }
                                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                                  >
                                    {respondingAppointmentId === apt.id ? 'Updating...' : 'Accept'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAppointmentModalError(null);
                                      setReschedulingAppointment(apt);
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl border border-violet-500/30 text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 text-xs font-semibold transition cursor-pointer"
                                  >
                                    Reschedule
                                  </button>
                                  <button
                                    type="button"
                                    disabled={respondingAppointmentId === apt.id}
                                    onClick={() => {
                                      setRejectingAppointment(apt);
                                      setRejectionReason('');
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Upcoming Confirmed / Rescheduled */}
                      <section className="space-y-3">
                        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                          Upcoming Appointments ({upcomingAppointments.length})
                        </h2>
                        {upcomingAppointments.length === 0 ? (
                          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-6 text-xs text-[var(--text-muted)]">
                            No upcoming confirmed appointments.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {upcomingAppointments.map((apt) => (
                              <div
                                key={apt.id}
                                className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-3"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-bold text-[var(--text-primary)]">
                                      {formatDate(apt.appointmentDate)} · {apt.timeSlot}
                                    </p>
                                    <p className="text-xs text-[var(--text-secondary)] capitalize mt-0.5">
                                      {(apt.appointmentType || 'consultation').replace(/_/g, ' ')} ·{' '}
                                      {apt.consultationMode === 'online'
                                        ? 'Online Video'
                                        : 'In-Person Clinic'}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${getAppointmentBadgeClass(apt.status)}`}
                                  >
                                    {apt.status}
                                  </span>
                                </div>
                                {apt.reason && (
                                  <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] rounded-xl p-3 border border-[var(--border-primary)]">
                                    Reason: {apt.reason}
                                  </p>
                                )}
                                {apt.followUpInstructions && (
                                  <p className="text-xs text-[var(--text-secondary)] bg-emerald-500/5 rounded-xl p-3 border border-emerald-500/20">
                                    <strong className="text-emerald-700 dark:text-emerald-300">
                                      Instructions:{' '}
                                    </strong>
                                    {apt.followUpInstructions}
                                  </p>
                                )}
                                {apt.recommendedTestsOrReports && (
                                  <p className="text-xs text-[var(--text-secondary)]">
                                    <strong>Bring Tests/Reports:</strong> {apt.recommendedTestsOrReports}
                                  </p>
                                )}
                                {apt.recommendedNextVisitDate && (
                                  <p className="text-xs text-sky-600 dark:text-sky-400 font-semibold">
                                    Recommended Next Visit: {formatDate(apt.recommendedNextVisitDate)}
                                  </p>
                                )}
                                {apt.additionalNotes && (
                                  <p className="text-[11px] text-[var(--text-muted)] italic">
                                    Doctor Note: {apt.additionalNotes}
                                  </p>
                                )}
                                {apt.rescheduleHistory && apt.rescheduleHistory.length > 0 && (
                                  <div className="text-[11px] text-violet-700 dark:text-violet-300 bg-violet-500/10 rounded-xl px-3 py-2 border border-violet-500/20">
                                    Rescheduled {apt.rescheduleHistory.length}x (Previous:{' '}
                                    {formatDate(
                                      apt.rescheduleHistory[apt.rescheduleHistory.length - 1]
                                        .previousAppointmentDate
                                    )}{' '}
                                    ·{' '}
                                    {
                                      apt.rescheduleHistory[apt.rescheduleHistory.length - 1]
                                        .previousTimeSlot
                                    }
                                    )
                                  </div>
                                )}
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setCompletingAppointment(apt)}
                                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
                                  >
                                    Complete Consultation
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAppointmentModalError(null);
                                      setReschedulingAppointment(apt);
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl border border-violet-500/30 text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 text-xs font-semibold transition cursor-pointer"
                                  >
                                    Reschedule
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCancelingAppointment(apt)}
                                    className="px-3.5 py-1.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      {/* Previous */}
                      <section className="space-y-3">
                        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                          Previous & History ({previousAppointments.length})
                        </h2>
                        {previousAppointments.length === 0 ? (
                          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-6 text-xs text-[var(--text-muted)]">
                            No previous appointments yet.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {previousAppointments.map((apt) => (
                              <div
                                key={apt.id}
                                className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-2.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <span className="text-sm font-bold text-[var(--text-primary)]">
                                      {formatDate(apt.appointmentDate)} · {apt.timeSlot}
                                    </span>
                                    <span className="ml-2 text-xs text-[var(--text-muted)] capitalize">
                                      ({(apt.appointmentType || 'consultation').replace(/_/g, ' ')})
                                    </span>
                                  </div>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${getAppointmentBadgeClass(apt.status)}`}
                                  >
                                    {apt.status.replace('_', ' ')}
                                  </span>
                                </div>
                                {apt.consultationNotes && (
                                  <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] rounded-xl p-3 border border-[var(--border-primary)]">
                                    <span className="font-bold text-[var(--text-primary)]">
                                      Notes:{' '}
                                    </span>
                                    {apt.consultationNotes}
                                  </div>
                                )}
                                {apt.prescription && (
                                  <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] rounded-xl p-3 border border-[var(--border-primary)]">
                                    <span className="font-bold text-[var(--text-primary)]">
                                      Prescription Note:{' '}
                                    </span>
                                    {apt.prescription}
                                  </div>
                                )}
                                {apt.rejectionReason && (
                                  <p className="text-xs text-rose-600 dark:text-rose-400">
                                    Rejection reason: {apt.rejectionReason}
                                  </p>
                                )}
                                {apt.cancelReason && (
                                  <p className="text-xs text-rose-600 dark:text-rose-400">
                                    Cancellation reason: {apt.cancelReason}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </>
                  )}
                </div>
              )}

              {/* ── TAB C: TESTS & SCANS ───────────────────────────── */}
              {activeTab === 'tests' && (
                <div className="space-y-6">
                  {/* Doctor-Initiated Investigation Requests */}
                  <section className="space-y-4">
                    {testRequests.some((r) => r.status === 'REPORT_SUBMITTED') && (
                      <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-xs font-semibold text-violet-700 dark:text-violet-300 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Awaiting Clinical Review: {displayName} has submitted{' '}
                          <strong>
                            {
                              testRequests.filter(
                                (r) => r.status === 'REPORT_SUBMITTED'
                              ).length
                            }
                          </strong>{' '}
                          investigation report
                          {testRequests.filter(
                            (r) => r.status === 'REPORT_SUBMITTED'
                          ).length === 1
                            ? ''
                            : 's'}{' '}
                          awaiting your review.
                        </span>
                        <button
                          type="button"
                          onClick={() => setRequestStatusFilter('REPORT_SUBMITTED')}
                          className="underline font-bold cursor-pointer"
                        >
                          View Awaiting Review
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4">
                      <div>
                        <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                          Investigation Requests ({testRequests.length})
                        </h2>
                        <p className="text-xs text-[var(--text-muted)]">
                          Doctor-ordered tests and scans, submitted patient reports, and clinical reviews.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(
                          [
                            { key: 'all', label: `All (${testRequests.length})` },
                            {
                              key: 'REPORT_SUBMITTED',
                              label: `Awaiting Review (${testRequests.filter(
                                (r) => r.status === 'REPORT_SUBMITTED'
                              ).length
                                })`,
                            },
                            {
                              key: 'REVIEWED',
                              label: `Reviewed (${testRequests.filter((r) => r.status === 'REVIEWED')
                                .length
                                })`,
                            },
                            {
                              key: 'ADDITIONAL_INFO_REQUIRED',
                              label: `Additional Info Required (${testRequests.filter(
                                (r) => r.status === 'ADDITIONAL_INFO_REQUIRED'
                              ).length
                                })`,
                            },
                            {
                              key: 'REQUESTED',
                              label: `Pending Uploads (${testRequests.filter(
                                (r) =>
                                  r.status === 'REQUESTED' ||
                                  r.status === 'AWAITING_REPORT'
                              ).length
                                })`,
                            },
                            {
                              key: 'CANCELLED',
                              label: `Cancelled (${testRequests.filter((r) => r.status === 'CANCELLED')
                                .length
                                })`,
                            },
                          ] as const
                        ).map((pill) => (
                          <button
                            key={pill.key}
                            type="button"
                            onClick={() => setRequestStatusFilter(pill.key)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${requestStatusFilter === pill.key
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                              }`}
                          >
                            {pill.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setRequestModalError(null);
                            setShowRequestModal(true);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
                        >
                          + Order Test / Scan
                        </button>
                      </div>
                    </div>

                    {loadingTests ? (
                      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                        Loading investigation requests...
                      </div>
                    ) : filteredTestRequests.length === 0 ? (
                      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
                        No investigation requests match this filter for {displayName}.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredTestRequests.map((reqItem) => {
                          const statusMeta =
                            TEST_REQUEST_STATUS_META[reqItem.status];
                          const priorityMeta = getRequestPriorityMeta(
                            reqItem.priority
                          );
                          return (
                            <div
                              key={reqItem.id}
                              className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-3"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                                      {reqItem.testName}
                                    </h3>
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-surface)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                                      {getRequestCategoryLabel(reqItem.category)}
                                    </span>
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${priorityMeta.badge}`}
                                    >
                                      {priorityMeta.label}
                                    </span>
                                    {reqItem.fastingRequired && (
                                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                        Fasting Required
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-[var(--text-secondary)]">
                                    Requested: {formatRequestDate(reqItem.requestedDate)}
                                    {reqItem.dueDate
                                      ? ` · Due by ${formatRequestDate(reqItem.dueDate)}`
                                      : ''}
                                    {` · Ordered on ${formatDate(reqItem.createdAt)}`}
                                  </p>
                                </div>

                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border self-start ${statusMeta.badge}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </div>

                              {(() => {
                                const reports =
                                  reqItem.submittedReports &&
                                    reqItem.submittedReports.length > 0
                                    ? reqItem.submittedReports
                                    : reqItem.submittedReport
                                      ? [reqItem.submittedReport]
                                      : [];
                                if (reports.length === 0) return null;

                                const mappedCategory =
                                  reqItem.category === 'blood_test'
                                    ? ('blood_test' as const)
                                    : reqItem.category === 'ultrasound_scan'
                                      ? ('ultrasound' as const)
                                      : ('lab_report' as const);

                                return (
                                  <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3.5 space-y-2">
                                    <div className="text-xs font-bold text-violet-700 dark:text-violet-300">
                                      Submitted Attachment{reports.length === 1 ? '' : 's'} ({reports.length})
                                    </div>
                                    <ul className="space-y-2">
                                      {reports.map((rep, idx) => {
                                        const recordId =
                                          rep.medicalRecordId ||
                                          reqItem.medicalRecordIds?.[idx] ||
                                          (idx === 0
                                            ? reqItem.medicalRecordId
                                            : undefined);
                                        if (!recordId) return null;

                                        const mappedRecord = {
                                          id: recordId,
                                          testRequestId: reqItem.id,
                                          source: 'test_request' as const,
                                          title:
                                            reports.length > 1
                                              ? `${reqItem.testName} (${idx + 1}/${reports.length})`
                                              : reqItem.testName,
                                          category: mappedCategory,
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

                                        return (
                                          <li
                                            key={recordId}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-2.5"
                                          >
                                            <div className="min-w-0 flex-1">
                                              <p className="text-xs font-bold text-[var(--text-primary)] break-all">
                                                {rep.originalFileName}
                                              </p>
                                              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                                                Report Date: {formatRequestDate(rep.reportDate)} · Uploaded{' '}
                                                {formatDate(rep.uploadedAt)} ·{' '}
                                                {formatBytes(rep.fileSize)}
                                              </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setPreviewMedicalRecord(
                                                    mappedRecord
                                                  )
                                                }
                                                className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer"
                                              >
                                                Preview Report
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  void handleDownloadMedicalRecord(
                                                    mappedRecord
                                                  )
                                                }
                                                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer"
                                              >
                                                Download
                                              </button>
                                            </div>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                    {reports[0]?.patientNotes && (
                                      <p className="text-xs text-[var(--text-secondary)]">
                                        <strong>Patient Notes: </strong>
                                        {reports[0].patientNotes}
                                      </p>
                                    )}
                                  </div>
                                );
                              })()}

                              {reqItem.instructions && (
                                <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] rounded-xl p-3 border border-[var(--border-primary)]">
                                  <strong className="text-[var(--text-primary)]">
                                    Instructions:{' '}
                                  </strong>
                                  {reqItem.instructions}
                                </p>
                              )}

                              {reqItem.notes && (
                                <p className="text-xs text-[var(--text-muted)]">
                                  <strong className="text-[var(--text-secondary)]">
                                    Notes:{' '}
                                  </strong>
                                  {reqItem.notes}
                                </p>
                              )}

                              {reqItem.status === 'CANCELLED' &&
                                reqItem.cancelReason && (
                                  <p className="text-xs text-rose-600 dark:text-rose-400">
                                    Cancellation reason: {reqItem.cancelReason}
                                  </p>
                                )}

                              {reqItem.review && (
                                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-2 text-xs">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-[var(--text-primary)]">
                                      Clinical Review (
                                      {reqItem.review.reviewStatus ===
                                        'additional_info_required'
                                        ? 'Additional Info Requested'
                                        : 'Reviewed'}
                                      ) · {formatDateTime(reqItem.review.reviewedAt)}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${reqItem.review.sharedWithPatient
                                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                                        : 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25'
                                        }`}
                                    >
                                      {reqItem.review.sharedWithPatient
                                        ? 'Shared with Patient'
                                        : 'Doctor Internal Only'}
                                    </span>
                                  </div>

                                  {reqItem.review.clinicalObservations && (
                                    <p className="text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Observations:{' '}
                                      </strong>
                                      {reqItem.review.clinicalObservations}
                                    </p>
                                  )}
                                  {reqItem.review.findings && (
                                    <p className="text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Findings:{' '}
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
                                  {reqItem.review.additionalInfoMessage && (
                                    <p className="text-amber-700 dark:text-amber-300 font-semibold">
                                      Additional Info Requested:{' '}
                                      {reqItem.review.additionalInfoMessage}
                                    </p>
                                  )}
                                  {(reqItem.review.additionalTestsRequired ||
                                    reqItem.review.followUpRecommended ||
                                    (reqItem.reviewHistory &&
                                      reqItem.reviewHistory.length > 1)) && (
                                      <div className="flex flex-wrap items-center gap-2 pt-1">
                                        {reqItem.review.additionalTestsRequired && (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                            Additional Tests Recommended
                                          </span>
                                        )}
                                        {reqItem.review.followUpRecommended && (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25">
                                            Follow-up Recommended
                                          </span>
                                        )}
                                        {reqItem.reviewHistory &&
                                          reqItem.reviewHistory.length > 1 && (
                                            <span className="text-[11px] text-[var(--text-muted)]">
                                              Audit history: {reqItem.reviewHistory.length} entries
                                            </span>
                                          )}
                                      </div>
                                    )}
                                </div>
                              )}

                              {(reqItem.status === 'REQUESTED' ||
                                reqItem.status === 'AWAITING_REPORT' ||
                                reqItem.status === 'REPORT_SUBMITTED' ||
                                reqItem.status === 'REVIEWED' ||
                                reqItem.status === 'ADDITIONAL_INFO_REQUIRED') && (
                                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-primary)]/60">
                                    {(reqItem.status === 'REPORT_SUBMITTED' ||
                                      reqItem.status === 'REVIEWED' ||
                                      reqItem.status === 'ADDITIONAL_INFO_REQUIRED') && (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setReviewModalError(null);
                                              setReviewingRequest(reqItem);
                                            }}
                                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                                          >
                                            {reqItem.status === 'REPORT_SUBMITTED'
                                              ? 'Review Report'
                                              : 'Update Review'}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setRequestModalError(null);
                                              setShowRequestModal(true);
                                            }}
                                            className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-400 text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                                          >
                                            + Request Additional Tests
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setAppointmentModalError(null);
                                              setShowScheduleAppointmentModal(true);
                                            }}
                                            className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-400 text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                                          >
                                            + Schedule Follow-up
                                          </button>
                                        </>
                                      )}

                                    {(reqItem.status === 'REQUESTED' ||
                                      reqItem.status === 'AWAITING_REPORT') && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRequestCancelReason('');
                                            setCancellingRequest(reqItem);
                                          }}
                                          className="px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition cursor-pointer"
                                        >
                                          Cancel Request
                                        </button>
                                      )}
                                  </div>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Existing Scheduled Lab Appointments & Test Records */}
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {(
                          [
                            { key: 'all', label: 'All Scheduled Tests' },
                            { key: 'upcoming', label: 'Scheduled / Upcoming' },
                            { key: 'completed', label: 'Completed / Results' },
                          ] as const
                        ).map((pill) => (
                          <button
                            key={pill.key}
                            type="button"
                            onClick={() => setTestsFilter(pill.key)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${testsFilter === pill.key
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                              }`}
                          >
                            {pill.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingTest(null);
                          setTestModalError(null);
                          setShowTestModal(true);
                        }}
                        className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] text-[var(--text-primary)] text-xs font-semibold transition cursor-pointer"
                      >
                        + Schedule Lab Appointment
                      </button>
                    </div>

                    {loadingTests ? (
                      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                        Loading tests and scans...
                      </div>
                    ) : filteredTests.length === 0 ? (
                      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
                        No tests or scans match this filter for {displayName}.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredTests.map((test) => {
                          const statusMeta = getTestStatusMeta(test.status);
                          return (
                            <div
                              key={test.id}
                              className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-3"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                                      {test.testName}
                                    </h3>
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-surface)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                                      {getTestTypeLabel(test.testType)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                                    {formatTestDate(test.testDate)} ·{' '}
                                    {formatTestTime(test.testTime)} · {test.hospitalName}
                                  </p>
                                </div>
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border self-start ${statusMeta.badge}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </div>

                              {test.instructions && (
                                <p className="text-xs text-[var(--text-secondary)]">
                                  <strong className="text-[var(--text-primary)]">
                                    Instructions:{' '}
                                  </strong>
                                  {test.instructions}
                                </p>
                              )}

                              {test.resultsSummary && (
                                <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs text-[var(--text-primary)]">
                                  <span className="font-bold block mb-0.5">
                                    Results Summary
                                  </span>
                                  {test.resultsSummary}
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-primary)]/60">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTest(test);
                                    setTestModalError(null);
                                    setShowTestModal(true);
                                  }}
                                  className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer"
                                >
                                  Edit / Add Results
                                </button>

                                <label className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer">
                                  {uploadingReportTestId === test.id
                                    ? 'Uploading...'
                                    : test.hasReport
                                      ? 'Replace Report'
                                      : 'Upload Report'}
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    className="hidden"
                                    disabled={uploadingReportTestId === test.id}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        void handleUploadTestReport(test.id, file);
                                      }
                                      e.target.value = '';
                                    }}
                                  />
                                </label>

                                {test.hasReport && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setPreviewTestReport(test)}
                                      className="px-3 py-1.5 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold hover:bg-emerald-600/20 transition cursor-pointer"
                                    >
                                      Preview Report
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDownloadTestReport(test)}
                                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
                                    >
                                      Download
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* ── TAB D: MEDICAL RECORDS ─────────────────────────── */}
              {activeTab === 'records' && (
                <div className="space-y-4">
                  {loadingRecords ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                      Loading medical records...
                    </div>
                  ) : recordsResponse && !recordsResponse.consentGranted ? (
                    <div className="bg-[var(--bg-card)] border border-amber-500/30 rounded-2xl p-10 text-center space-y-2.5">
                      <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                        Medical Records Consent Not Granted
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                        {displayName} has chosen not to share their personal uploaded medical documents at this time. When they enable medical records consent in their Care settings, permitted records will appear here.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Record Filters */}
                      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRecordCategory('')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${recordCategory === ''
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                              }`}
                          >
                            All Documents
                          </button>
                          {MEDICAL_RECORD_CATEGORY_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setRecordCategory(opt.value)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${recordCategory === opt.value
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                                }`}
                            >
                              {opt.shortLabel}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto shrink-0">
                          <input
                            type="text"
                            value={recordSearch}
                            onChange={(e) => setRecordSearch(e.target.value)}
                            placeholder="Search document title..."
                            className="w-full sm:w-52 px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                          />
                          <select
                            value={recordSort}
                            onChange={(e) =>
                              setRecordSort(e.target.value as 'newest' | 'oldest')
                            }
                            aria-label="Sort medical records"
                            className="w-full sm:w-auto px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                          >
                            <option value="newest">Newest First</option>
                            <option value="oldest">Oldest First</option>
                          </select>
                        </div>
                      </div>

                      {!recordsResponse?.records ||
                        recordsResponse.records.items.length === 0 ? (
                        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
                          No uploaded medical records found matching your filters.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {recordsResponse.records.items.map((rec) => {
                            const catMeta = MEDICAL_RECORD_CATEGORY_OPTIONS.find(
                              (c) => c.value === rec.category
                            );
                            return (
                              <div
                                key={rec.id}
                                className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                                      {rec.title}
                                    </h3>
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${catMeta?.badge ||
                                        'bg-[var(--bg-muted)] text-[var(--text-secondary)]'
                                        }`}
                                    >
                                      {catMeta?.shortLabel || rec.category}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[var(--text-secondary)]">
                                    Document Date: {formatDate(rec.documentDate)} ·{' '}
                                    {formatBytes(rec.fileSize)}
                                  </p>
                                  {rec.description && (
                                    <p className="text-xs text-[var(--text-muted)]">
                                      {rec.description}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-primary)]/60">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewMedicalRecord(rec)}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold hover:bg-emerald-600/20 transition cursor-pointer"
                                  >
                                    Secure Preview
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDownloadMedicalRecord(rec)
                                    }
                                    className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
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
                </div>
              )}

              {/* ── TAB E: CONSULTATIONS & FOLLOW-UPS ──────────────── */}
              {activeTab === 'consultations' && (
                <div className="space-y-6">
                  {loadingConsultations ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                      Loading consultation notes & follow-ups...
                    </div>
                  ) : !consultationsData ? null : (
                    <>
                      {/* Structured Consultation Notes */}
                      <section className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4">
                          <div>
                            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                              Consultation Records (
                              {consultationsData.consultationNotes.length})
                            </h2>
                            <p className="text-xs text-[var(--text-muted)]">
                              Document clinical observations, assessments, plans, prescriptions, and follow-ups.
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setConsultationModalError(null);
                                setEditingConsultation(null);
                                setShowConsultationModal(true);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                            >
                              + New Consultation
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPrescriptionModalError(null);
                                setEditingPrescription(null);
                                setRxLinkedConsultationId('');
                                setShowPrescriptionModal(true);
                              }}
                              className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
                            >
                              + Write Prescription
                            </button>
                          </div>
                        </div>

                        {consultationsData.consultationNotes.length === 0 ? (
                          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-6 text-xs text-[var(--text-muted)]">
                            No structured consultation notes recorded for {displayName} yet.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {consultationsData.consultationNotes.map((note) => {
                              const linkedRx =
                                consultationsData.prescriptions.filter(
                                  (rx) => rx.consultationNoteId === note.id
                                );
                              const auditCount = note.auditHistory?.length ?? 0;

                              return (
                                <div
                                  key={note.id}
                                  className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-3"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-bold text-[var(--text-primary)]">
                                          Consultation · {formatDate(note.consultationDate)}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--bg-surface)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                                          {(note.consultationType || 'routine_antenatal').replace(/_/g, ' ')}
                                        </span>
                                        <span
                                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${note.status === 'finalized'
                                            ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25'
                                            : 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25'
                                            }`}
                                        >
                                          {note.status || 'draft'}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                                        {note.doctorName || 'Attending Doctor'}
                                        {note.pregnancyWeek
                                          ? ` · Week ${note.pregnancyWeek}`
                                          : ''}
                                        {note.trimester
                                          ? ` · Trimester ${note.trimester}`
                                          : ''}
                                        {note.appointmentId
                                          ? ' · Linked to Appointment'
                                          : ''}
                                      </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${note.visibility === 'shared_with_patient'
                                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                                          : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                                          }`}
                                      >
                                        {note.visibility === 'shared_with_patient'
                                          ? 'Shared with Patient'
                                          : 'Doctor Only'}
                                      </span>
                                      {note.visibility !== 'shared_with_patient' && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleShareConsultation(note.id)
                                          }
                                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition cursor-pointer"
                                        >
                                          Share Now
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {note.chiefComplaints && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Chief Complaints:{' '}
                                      </strong>
                                      {note.chiefComplaints}
                                    </p>
                                  )}

                                  <p className="text-xs text-[var(--text-primary)]">
                                    <strong>Summary: </strong>
                                    {note.summary}
                                  </p>

                                  {note.clinicalObservations && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Observations:{' '}
                                      </strong>
                                      {note.clinicalObservations}
                                    </p>
                                  )}
                                  {note.examinationFindings && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Examination Findings:{' '}
                                      </strong>
                                      {note.examinationFindings}
                                    </p>
                                  )}
                                  {note.assessment && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Assessment:{' '}
                                      </strong>
                                      {note.assessment}
                                    </p>
                                  )}
                                  {note.diagnosis && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Diagnosis:{' '}
                                      </strong>
                                      {note.diagnosis}
                                    </p>
                                  )}
                                  {note.treatmentPlan && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Treatment Plan:{' '}
                                      </strong>
                                      {note.treatmentPlan}
                                    </p>
                                  )}
                                  {note.recommendations && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Recommendations:{' '}
                                      </strong>
                                      {note.recommendations}
                                    </p>
                                  )}
                                  {note.patientInstructions && (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      <strong className="text-[var(--text-primary)]">
                                        Patient Instructions:{' '}
                                      </strong>
                                      {note.patientInstructions}
                                    </p>
                                  )}
                                  {note.privateNotes && (
                                    <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/5 border border-amber-500/20 rounded-xl p-2.5">
                                      <strong>Private Clinical Note: </strong>
                                      {note.privateNotes}
                                    </p>
                                  )}

                                  {(note.followUpRecommended ||
                                    note.additionalTestsRequired ||
                                    linkedRx.length > 0) && (
                                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                        {note.followUpRecommended && (
                                          <span className="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25 font-semibold">
                                            Follow-up Recommended
                                            {note.followUpTimeframe
                                              ? `: ${note.followUpTimeframe}`
                                              : ''}
                                          </span>
                                        )}
                                        {note.additionalTestsRequired && (
                                          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 font-semibold">
                                            Additional Tests Required
                                          </span>
                                        )}
                                        {linkedRx.length > 0 && (
                                          <span className="px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/25 font-semibold">
                                            {linkedRx.length} Linked Prescription
                                            {linkedRx.length === 1 ? '' : 's'}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                  {expandedAuditNoteId === note.id &&
                                    note.auditHistory &&
                                    note.auditHistory.length > 0 && (
                                      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-3 space-y-1.5 text-[11px]">
                                        <p className="font-bold text-[var(--text-primary)]">
                                          Consultation Audit History ({auditCount})
                                        </p>
                                        {note.auditHistory.map((entry, idx) => (
                                          <p
                                            key={idx}
                                            className="text-[var(--text-secondary)]"
                                          >
                                            <strong className="uppercase">
                                              {entry.action}
                                            </strong>{' '}
                                            by {entry.actorName || 'Doctor'} on{' '}
                                            {formatDateTime(entry.timestamp)}
                                            {entry.reason
                                              ? ` — Reason: ${entry.reason}`
                                              : ''}
                                          </p>
                                        ))}
                                      </div>
                                    )}

                                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-primary)]/60">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConsultationModalError(null);
                                        setEditingConsultation(note);
                                        setShowConsultationModal(true);
                                      }}
                                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] hover:border-emerald-400 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                                    >
                                      {note.status === 'finalized'
                                        ? 'Amend Record'
                                        : 'Edit Draft'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPrescriptionModalError(null);
                                        setEditingPrescription(null);
                                        setRxLinkedConsultationId(note.id);
                                        setShowPrescriptionModal(true);
                                      }}
                                      className="px-3 py-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300 text-xs font-semibold cursor-pointer"
                                    >
                                      + Add Prescription
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRequestModalError(null);
                                        setShowRequestModal(true);
                                      }}
                                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                                    >
                                      + Order Test
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAppointmentModalError(null);
                                        setShowScheduleAppointmentModal(true);
                                      }}
                                      className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                                    >
                                      + Schedule Follow-up
                                    </button>
                                    {auditCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedAuditNoteId((prev) =>
                                            prev === note.id ? null : note.id
                                          )
                                        }
                                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                      >
                                        {expandedAuditNoteId === note.id
                                          ? 'Hide Audit Log'
                                          : `Audit Log (${auditCount})`}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>

                      {/* Appointment Consultation Summaries */}
                      {consultationsData.appointmentConsultations.length > 0 && (
                        <section className="space-y-3">
                          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                            Appointment Consultation Records (
                            {consultationsData.appointmentConsultations.length})
                          </h2>
                          <div className="space-y-3">
                            {consultationsData.appointmentConsultations.map((apt) => (
                              <div
                                key={apt.id}
                                className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4 space-y-1.5 text-xs"
                              >
                                <div className="font-bold text-[var(--text-primary)]">
                                  {formatDate(apt.appointmentDate)} · {apt.timeSlot}
                                </div>
                                {apt.consultationNotes && (
                                  <p className="text-[var(--text-secondary)]">
                                    {apt.consultationNotes}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Follow-Up Recommendations */}
                      <section className="space-y-3">
                        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                          Follow-Up Recommendations (
                          {consultationsData.followUpRecommendations.length})
                        </h2>
                        {consultationsData.followUpRecommendations.length === 0 ? (
                          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-6 text-xs text-[var(--text-muted)]">
                            No follow-up recommendations recorded yet.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {consultationsData.followUpRecommendations.map((fu) => (
                              <div
                                key={fu.id}
                                className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-2"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                                    {fu.title}
                                  </h3>
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-[var(--bg-surface)] border border-[var(--border-primary)]">
                                    {fu.status}
                                  </span>
                                </div>
                                <p className="text-xs text-[var(--text-secondary)]">
                                  {fu.description}
                                </p>
                                <div className="flex items-center justify-between pt-2 text-[11px] text-[var(--text-muted)]">
                                  <span>
                                    Target:{' '}
                                    {fu.timeframe ||
                                      formatDate(fu.recommendedDate)}
                                  </span>
                                  {fu.visibility !== 'shared_with_patient' ? (
                                    <button
                                      type="button"
                                      onClick={() => void handleShareFollowUp(fu.id)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                                    >
                                      Share
                                    </button>
                                  ) : (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                      Shared with Patient
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </>
                  )}
                </div>
              )}

              {/* ── TAB F: PRESCRIPTIONS ───────────────────────────── */}
              {activeTab === 'prescriptions' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4">
                    <div>
                      <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                        Patient Prescriptions (
                        {consultationsData?.prescriptions.length ?? 0})
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        Verify medications, publish patient-accessible Rx PDFs, and track discontinuations.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPrescriptionModalError(null);
                        setEditingPrescription(null);
                        setRxLinkedConsultationId('');
                        setShowPrescriptionModal(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      + New Prescription
                    </button>
                  </div>

                  {loadingConsultations ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                      Loading prescriptions...
                    </div>
                  ) : !consultationsData ||
                    consultationsData.prescriptions.length === 0 ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
                      No prescriptions recorded for {displayName} yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {consultationsData.prescriptions.map((rx) => {
                        const auditCount = rx.auditHistory?.length ?? 0;
                        return (
                          <div
                            key={rx.id}
                            className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                                    Prescription · {formatDate(rx.prescriptionDate)}
                                  </h3>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--bg-surface)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                                    {rx.status}
                                  </span>
                                  {rx.doctorVerified && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20">
                                      Verified
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                                  {rx.doctorName || 'Prescribing Doctor'}
                                  {rx.doctorQualification
                                    ? ` · ${rx.doctorQualification}`
                                    : ''}
                                  {rx.doctorRegistrationNumber
                                    ? ` · Reg. ${rx.doctorRegistrationNumber}`
                                    : ''}
                                  {rx.consultationNoteId
                                    ? ' · Linked to Consultation'
                                    : ''}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${rx.visibility === 'shared_with_patient'
                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                                    }`}
                                >
                                  {rx.visibility === 'shared_with_patient'
                                    ? 'Shared with Patient'
                                    : 'Private Draft'}
                                </span>
                                {rx.visibility !== 'shared_with_patient' &&
                                  rx.status !== 'cancelled' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleSharePrescription(rx.id)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition cursor-pointer"
                                    >
                                      Verify & Share
                                    </button>
                                  )}
                              </div>
                            </div>

                            {rx.status === 'cancelled' && rx.discontinueReason && (
                              <p className="text-xs text-rose-600 dark:text-rose-400">
                                Discontinued reason: {rx.discontinueReason}
                              </p>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {rx.medications.map((med, idx) => (
                                <div
                                  key={`${rx.id}-med-${idx}`}
                                  className={`rounded-xl border p-3 text-xs space-y-1 ${med.status === 'discontinued'
                                    ? 'border-rose-500/30 bg-rose-500/5'
                                    : 'bg-[var(--bg-surface)] border-[var(--border-primary)]'
                                    }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="font-bold text-[var(--text-primary)]">
                                      {med.medicationName} — {med.dosage}
                                    </div>
                                    {med.status === 'discontinued' ? (
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                                        Discontinued
                                      </span>
                                    ) : rx.status !== 'cancelled' ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setDiscontinueReason('');
                                          setDiscontinueTarget({
                                            prescription: rx,
                                            medicationIndex: idx,
                                            medicationName: med.medicationName,
                                          });
                                        }}
                                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer shrink-0"
                                      >
                                        Discontinue
                                      </button>
                                    ) : null}
                                  </div>
                                  <div className="text-[var(--text-secondary)]">
                                    {med.frequency} · Route:{' '}
                                    {(med.route || 'oral').replace(/_/g, ' ')} ·{' '}
                                    {med.duration}
                                    {med.mealTiming
                                      ? ` · ${med.mealTiming.replace(/_/g, ' ')}`
                                      : ''}
                                  </div>
                                  {(med.startDate || med.endDate) && (
                                    <div className="text-[11px] text-[var(--text-muted)]">
                                      Start: {formatDate(med.startDate)}
                                      {med.endDate
                                        ? ` · End: ${formatDate(med.endDate)}`
                                        : ''}
                                    </div>
                                  )}
                                  {med.instructions && (
                                    <div className="text-[var(--text-muted)]">
                                      {med.instructions}
                                    </div>
                                  )}
                                  {med.status === 'discontinued' &&
                                    med.discontinueReason && (
                                      <div className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                                        Reason: {med.discontinueReason}
                                      </div>
                                    )}
                                </div>
                              ))}
                            </div>

                            {rx.generalInstructions && (
                              <p className="text-xs text-[var(--text-secondary)]">
                                <strong>General Instructions: </strong>
                                {rx.generalInstructions}
                              </p>
                            )}

                            {expandedAuditRxId === rx.id &&
                              rx.auditHistory &&
                              rx.auditHistory.length > 0 && (
                                <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-3 space-y-1 text-[11px]">
                                  <p className="font-bold text-[var(--text-primary)]">
                                    Prescription Audit History ({auditCount})
                                  </p>
                                  {rx.auditHistory.map((entry, idx) => (
                                    <p
                                      key={idx}
                                      className="text-[var(--text-secondary)]"
                                    >
                                      <strong className="uppercase">
                                        {entry.action.replace(/_/g, ' ')}
                                      </strong>{' '}
                                      by {entry.actorName || 'Doctor'} on{' '}
                                      {formatDateTime(entry.timestamp)}
                                      {entry.reason ? ` — ${entry.reason}` : ''}
                                    </p>
                                  ))}
                                </div>
                              )}

                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-primary)]/60">
                              <button
                                type="button"
                                onClick={() => setPreviewPrescription(rx)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold cursor-pointer"
                              >
                                View Rx Document
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDownloadPrescriptionDoc(rx)}
                                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                              >
                                Download PDF
                              </button>
                              {rx.status !== 'cancelled' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPrescriptionModalError(null);
                                      setEditingPrescription(rx);
                                      setRxLinkedConsultationId('');
                                      setShowPrescriptionModal(true);
                                    }}
                                    className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                                  >
                                    {rx.status === 'draft' ? 'Edit Rx' : 'Amend Rx'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDiscontinueReason('');
                                      setDiscontinueTarget({ prescription: rx });
                                    }}
                                    className="px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                                  >
                                    Discontinue Rx
                                  </button>
                                </>
                              )}
                              {auditCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedAuditRxId((prev) =>
                                      prev === rx.id ? null : rx.id
                                    )
                                  }
                                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  {expandedAuditRxId === rx.id
                                    ? 'Hide Audit Log'
                                    : `Audit Log (${auditCount})`}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ── TAB G: CARE TIMELINE ───────────────────────────── */}
              {activeTab === 'timeline' && (
                <CareTimelinePanel
                  key={`${patient.patientId}-${timelineRefreshKey}`}
                  mode="doctor"
                  patientId={patient.patientId}
                  patientName={displayName}
                  onNavigateTarget={(target) => {
                    if (target === 'appointments') setActiveTab('appointments');
                    else if (target === 'consultations') setActiveTab('consultations');
                    else if (target === 'tests') setActiveTab('tests');
                    else if (target === 'records') setActiveTab('records');
                    else if (target === 'prescriptions') setActiveTab('prescriptions');
                    else setActiveTab('overview');
                  }}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[var(--border-primary)] bg-[var(--bg-surface)] py-4 text-center text-xs text-[var(--text-muted)]">
          © {new Date().getFullYear()} PregnaCare Health • Verified Doctor Practice Portal
        </footer>
      </div>

      {/* ── Reused Modals ───────────────────────────────────── */}
      {(showScheduleAppointmentModal || reschedulingAppointment) && patient && (
        <DoctorScheduleAppointmentModal
          patient={{
            patientId: patient.patientId,
            patientName: displayName,
            sharePregnancyDetails: patient.sharePregnancyDetails,
            pregnancyWeek: patient.pregnancyWeek,
            pregnancyDay: patient.pregnancyDay,
            trimester: patient.trimester,
            lmpDate: patient.lmpDate,
            edd: patient.edd,
          }}
          reschedulingAppointment={reschedulingAppointment}
          saving={savingAppointment}
          serverError={appointmentModalError}
          onClose={() => {
            setShowScheduleAppointmentModal(false);
            setReschedulingAppointment(null);
            setAppointmentModalError(null);
          }}
          onSchedule={handleScheduleDoctorAppointment}
          onReschedule={handleRescheduleAppointment}
        />
      )}

      {rejectingAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Decline Appointment Request on {formatDate(rejectingAppointment.appointmentDate)}?
            </h3>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Optional reason or alternative timing suggestion for patient..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={respondingAppointmentId === rejectingAppointment.id}
                onClick={() => setRejectingAppointment(null)}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Keep Pending
              </button>
              <button
                type="button"
                disabled={respondingAppointmentId === rejectingAppointment.id}
                onClick={() =>
                  void handleRespondAppointmentRequest(
                    rejectingAppointment.id,
                    'reject',
                    rejectionReason
                  )
                }
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {respondingAppointmentId === rejectingAppointment.id
                  ? 'Declining...'
                  : 'Decline Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {completingAppointment && (
        <DoctorCompleteConsultationModal
          appointment={completingAppointment}
          onClose={() => setCompletingAppointment(null)}
          onSubmit={handleSaveConsultation}
        />
      )}

      {cancelingAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Cancel Appointment on {formatDate(cancelingAppointment.appointmentDate)}?
            </h3>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Optional cancellation reason..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCanceling}
                onClick={() => setCancelingAppointment(null)}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Keep
              </button>
              <button
                type="button"
                disabled={isCanceling}
                onClick={() => void handleCancelAppointment()}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isCanceling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showTestModal && patient && (
        <DoctorTestFormModal
          initial={editingTest}
          patients={[
            {
              id: patient.patientId,
              name: displayName,
              email: patient.email || '',
              pregnancyWeek: patient.pregnancyWeek,
              relationshipType: 'primary',
            },
          ]}
          defaultPatientId={patient.patientId}
          saving={savingTest}
          serverError={testModalError}
          onClose={() => {
            setShowTestModal(false);
            setEditingTest(null);
            setTestModalError(null);
          }}
          onCreate={handleCreateTest}
          onUpdate={handleUpdateTest}
        />
      )}

      {reviewingRequest && (
        <DoctorReportReviewModal
          request={reviewingRequest}
          patientName={displayName}
          saving={savingReview}
          serverError={reviewModalError}
          onClose={() => {
            setReviewingRequest(null);
            setReviewModalError(null);
          }}
          onPreviewAttachment={(rec) => setPreviewMedicalRecord(rec)}
          onDownloadAttachment={(rec) => void handleDownloadMedicalRecord(rec)}
          onSubmitReview={handleSubmitReportReview}
          onRequestAdditionalTests={() => {
            setReviewingRequest(null);
            setReviewModalError(null);
            setRequestModalError(null);
            setShowRequestModal(true);
          }}
          onScheduleFollowUp={() => {
            setReviewingRequest(null);
            setReviewModalError(null);
            setAppointmentModalError(null);
            setShowScheduleAppointmentModal(true);
          }}
        />
      )}

      {showRequestModal && patient && (
        <DoctorTestRequestModal
          patientId={patient.patientId}
          patientName={displayName}
          saving={savingRequest}
          serverError={requestModalError}
          onClose={() => {
            setShowRequestModal(false);
            setRequestModalError(null);
          }}
          onSubmit={handleSubmitTestRequestOrder}
        />
      )}

      {cancellingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Cancel Test Request: {cancellingRequest.testName}?
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              This will mark the investigation request as cancelled and keep it in the patient&apos;s record history.
            </p>
            <textarea
              rows={3}
              value={requestCancelReason}
              onChange={(e) => setRequestCancelReason(e.target.value)}
              placeholder="Optional reason for cancelling this investigation..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCancellingRequest}
                onClick={() => setCancellingRequest(null)}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Keep Request
              </button>
              <button
                type="button"
                disabled={isCancellingRequest}
                onClick={() => void handleConfirmCancelTestRequest()}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isCancellingRequest ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {previewTestReport && (
        <TestReportPreviewModal
          test={previewTestReport}
          onClose={() => setPreviewTestReport(null)}
          onDownload={(t) => void handleDownloadTestReport(t)}
        />
      )}

      {previewMedicalRecord && (
        <MedicalRecordPreviewModal
          record={previewMedicalRecord}
          onClose={() => setPreviewMedicalRecord(null)}
          onDownload={(r) => void handleDownloadMedicalRecord(r)}
        />
      )}

      {previewPrescription && (
        <PrescriptionDocumentPreviewModal
          prescription={previewPrescription}
          actor="doctor"
          onClose={() => setPreviewPrescription(null)}
          onDownload={(rx) => void handleDownloadPrescriptionDoc(rx)}
        />
      )}

      {showConsultationModal && patient && (
        <DoctorConsultationModal
          patientId={patient.patientId}
          patientName={displayName}
          pregnancyWeek={patient.pregnancyWeek}
          trimester={patient.trimester}
          appointments={appointments}
          editingConsultation={editingConsultation}
          saving={savingConsultation}
          serverError={consultationModalError}
          onClose={() => {
            setShowConsultationModal(false);
            setEditingConsultation(null);
            setConsultationModalError(null);
          }}
          onSave={handleSaveConsultationRecord}
        />
      )}

      {showPrescriptionModal && patient && (
        <DoctorPrescriptionModal
          patientId={patient.patientId}
          patientName={displayName}
          consultations={consultationsData?.consultationNotes || []}
          appointments={appointments}
          editingPrescription={editingPrescription}
          initialConsultationNoteId={rxLinkedConsultationId}
          saving={savingPrescription}
          serverError={prescriptionModalError}
          onClose={() => {
            setShowPrescriptionModal(false);
            setEditingPrescription(null);
            setRxLinkedConsultationId('');
            setPrescriptionModalError(null);
          }}
          onSave={handleSavePrescription}
        />
      )}

      {discontinueTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              {discontinueTarget.medicationName
                ? `Discontinue Medication: ${discontinueTarget.medicationName}?`
                : 'Discontinue Entire Prescription?'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              This action is recorded permanently in the prescription audit history. Please enter the clinical reason below.
            </p>
            <textarea
              rows={3}
              required
              value={discontinueReason}
              onChange={(e) => setDiscontinueReason(e.target.value)}
              placeholder="e.g., Patient completed course / mild GI intolerance — switched formulation..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isDiscontinuing}
                onClick={() => setDiscontinueTarget(null)}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Keep Active
              </button>
              <button
                type="button"
                disabled={isDiscontinuing || discontinueReason.trim().length < 3}
                onClick={() => void handleConfirmDiscontinuePrescription()}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isDiscontinuing ? 'Saving...' : 'Confirm Discontinue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorPatientDashboardPage;
