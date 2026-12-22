import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useDoctor } from '../hooks/useDoctor';
import { doctorApi } from '../api/doctor.api';
import {
  Appointment,
  DoctorPatientSummary,
  DoctorScheduleAppointmentRequest,
  PrimaryDoctorRelationship,
  RescheduleAppointmentRequest,
} from '../types/doctor.types';
import { getAuthErrorMessage } from '@/app/store/slices/auth.slice';
import { DoctorSidebar, DoctorNavTab } from '../components/DoctorSidebar';
import { DoctorNavbar } from '../components/DoctorNavbar';
import { DoctorSummaryStats } from '../components/DoctorSummaryStats';
import { DoctorTodaysAppointments } from '../components/DoctorTodaysAppointments';
import { DoctorUpcomingAppointments } from '../components/DoctorUpcomingAppointments';
import { DoctorAlertsPanel } from '../components/DoctorAlertsPanel';
import { DoctorCompleteConsultationModal, ConsultationCompletionOptions } from '../components/DoctorCompleteConsultationModal';
import {
  DoctorScheduleAppointmentModal,
  PatientPregnancyContext,
} from '../components/DoctorScheduleAppointmentModal';
import { DoctorTestsScansView } from '@/features/tests/components/DoctorTestsScansView';
import { DoctorCareManagementView } from '@/features/care/components/DoctorCareManagementView';
import { DoctorPrimaryRequestsView } from '../components/DoctorPrimaryRequestsView';
import { DoctorMyPatientsView } from '../components/DoctorMyPatientsView';
import { DoctorProfileView } from '../components/DoctorProfileView';
import { DoctorNotificationsView } from '../components/DoctorNotificationsView';
import { DoctorSettingsView } from '../components/DoctorSettingsView';
import { DoctorMedicalRecordsView } from '../components/DoctorMedicalRecordsView';
import { DoctorHelpView } from '../components/DoctorHelpView';
import { notificationApi } from '@/features/notifications/api/notification.api';
import { careApi } from '@/features/care/api/care.api';

const VALID_DOCTOR_TABS: ReadonlySet<DoctorNavTab> = new Set([
  'dashboard',
  'appointments',
  'primary_requests',
  'patients',
  'care',
  'tests',
  'records',
  'notifications',
  'reports',
  'profile',
  'settings',
  'help',
]);

const DoctorDashboardPage: React.FC = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { dashboard, loading, updatingProfile, logout, fetchDashboard, updateProfile } =
    useDoctor();

  // Navigation and layout state (synced with ?tab= URL query so refresh preserves tab)
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const tabParam = searchParams.get('tab');
  const activeTab: DoctorNavTab =
    tabParam && VALID_DOCTOR_TABS.has(tabParam as DoctorNavTab)
      ? (tabParam as DoctorNavTab)
      : 'dashboard';

  const setActiveTab = useCallback(
    (tab: DoctorNavTab) => {
      if (tab === 'dashboard') {
        setSearchParams({});
      } else {
        setSearchParams({ tab });
      }
    },
    [setSearchParams]
  );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTestsPatientId, setSelectedTestsPatientId] = useState<string>('');
  const [selectedCarePatientId, setSelectedCarePatientId] = useState<string>('');

  // Live Backend Data
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [primaryPatients, setPrimaryPatients] = useState<DoctorPatientSummary[]>([]);
  const [primaryRequests, setPrimaryRequests] = useState<PrimaryDoctorRelationship[]>([]);
  const [activePrimaryPatientsCount, setActivePrimaryPatientsCount] = useState<number>(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [appointmentTabFilter, setAppointmentTabFilter] = useState<
    'all' | 'pending' | 'upcoming' | 'completed' | 'closed'
  >('all');

  // Modals state
  const [activeCompletingAppointment, setActiveCompletingAppointment] = useState<Appointment | null>(null);
  const [cancelingAppointment, setCancelingAppointment] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCanceling, setIsCanceling] = useState<boolean>(false);
  const [rejectingAppointment, setRejectingAppointment] = useState<Appointment | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [respondingAppointmentId, setRespondingAppointmentId] = useState<string | null>(null);
  const [showScheduleAppointmentModal, setShowScheduleAppointmentModal] = useState<boolean>(false);
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null);
  const [savingAppointment, setSavingAppointment] = useState<boolean>(false);
  const [appointmentModalError, setAppointmentModalError] = useState<string | null>(null);

  // Decline primary doctor request state
  const [decliningRequestId, setDecliningRequestId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState<string>('');

  useEffect(() => {
    const state = location.state as {
      activeTab?: DoctorNavTab;
      selectedCarePatientId?: string;
      selectedTestsPatientId?: string;
    } | null;
    if (state?.activeTab && VALID_DOCTOR_TABS.has(state.activeTab)) {
      setSearchParams(
        state.activeTab === 'dashboard' ? {} : { tab: state.activeTab },
        { replace: true }
      );
    }
    if (state?.selectedCarePatientId) {
      setSelectedCarePatientId(state.selectedCarePatientId);
    }
    if (state?.selectedTestsPatientId) {
      setSelectedTestsPatientId(state.selectedTestsPatientId);
    }
  }, [location.state, setSearchParams]);

  const loadDoctorData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [aptsRes, reqsRes, patientsRes, notifRes] = await Promise.allSettled([
        doctorApi.getDoctorAppointments(),
        doctorApi.getDoctorPrimaryRequests(),
        doctorApi.getMyPrimaryPatients({ page: 1, limit: 100 }),
        notificationApi.getMyNotifications(),
      ]);
      if (aptsRes.status === 'fulfilled') {
        setAppointments(aptsRes.value.data || []);
      }
      if (reqsRes.status === 'fulfilled') {
        setPrimaryRequests(reqsRes.value.data || []);
      }
      if (patientsRes.status === 'fulfilled') {
        setPrimaryPatients(patientsRes.value.data?.items || []);
        setActivePrimaryPatientsCount(patientsRes.value.data?.trimesterCounts?.all ?? 0);
      }
      if (notifRes.status === 'fulfilled') {
        setUnreadNotificationCount(notifRes.value.unreadCount ?? 0);
      }
    } catch (err) {
      console.error('Failed to load doctor dashboard data:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    loadDoctorData();
  }, [fetchDashboard, loadDoctorData]);

  // Greeting based on time of day
  const greetingText = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  // Formatted current date string: "Tuesday, 21 September 2026"
  const formattedTodayDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, []);

  // Filter appointments for Today vs Upcoming
  const { todayAppointments, upcomingAppointments } = useMemo(() => {
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const tomorrowMidnight = new Date(todayMidnight);
    tomorrowMidnight.setDate(tomorrowMidnight.getDate() + 1);

    const query = searchQuery.trim().toLowerCase();

    const filtered = appointments.filter((apt) => {
      if (!query) return true;
      return (
        (apt.patientName || '').toLowerCase().includes(query) ||
        (apt.patientEmail || '').toLowerCase().includes(query) ||
        (apt.reason || '').toLowerCase().includes(query) ||
        (apt.timeSlot || '').toLowerCase().includes(query)
      );
    });

    const todayList: Appointment[] = [];
    const upcomingList: Appointment[] = [];

    filtered.forEach((apt) => {
      const aptDate = new Date(apt.appointmentDate);
      if (aptDate >= todayMidnight && aptDate < tomorrowMidnight) {
        todayList.push(apt);
      } else if (
        aptDate >= tomorrowMidnight &&
        (apt.status === 'scheduled' ||
          apt.status === 'confirmed' ||
          apt.status === 'rescheduled' ||
          apt.status === 'pending')
      ) {
        upcomingList.push(apt);
      }
    });

    return {
      todayAppointments: todayList,
      upcomingAppointments: upcomingList,
    };
  }, [appointments, searchQuery]);

  const scheduledAppointmentsCount = useMemo(() => {
    return appointments.filter(
      (a) =>
        a.status === 'scheduled' ||
        a.status === 'confirmed' ||
        a.status === 'rescheduled' ||
        a.status === 'pending'
    ).length;
  }, [appointments]);

  const schedulePatientOptions = useMemo<PatientPregnancyContext[]>(() => {
    return primaryPatients.map((p) => ({
      patientId: p.patientId,
      patientName: p.name,
      sharePregnancyDetails: p.sharePregnancyDetails,
      pregnancyWeek: p.pregnancyWeek,
      pregnancyDay: p.pregnancyDay,
      trimester: p.trimester,
      lmpDate: p.lmpDate,
      edd: p.edd,
    }));
  }, [primaryPatients]);

  const filteredTabAppointments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return appointments.filter((apt) => {
      if (
        query &&
        !(apt.patientName || '').toLowerCase().includes(query) &&
        !(apt.patientEmail || '').toLowerCase().includes(query) &&
        !(apt.reason || '').toLowerCase().includes(query) &&
        !(apt.timeSlot || '').toLowerCase().includes(query)
      ) {
        return false;
      }
      if (appointmentTabFilter === 'pending') return apt.status === 'pending';
      if (appointmentTabFilter === 'upcoming') {
        return (
          apt.status === 'scheduled' ||
          apt.status === 'confirmed' ||
          apt.status === 'rescheduled'
        );
      }
      if (appointmentTabFilter === 'completed') return apt.status === 'completed';
      if (appointmentTabFilter === 'closed') {
        return apt.status === 'cancelled' || apt.status === 'rejected';
      }
      return true;
    });
  }, [appointments, appointmentTabFilter, searchQuery]);

  // Complete consultation handler
  const handleSaveConsultation = async (
    appointmentId: string,
    notes: string,
    prescriptionText: string,
    options?: ConsultationCompletionOptions
  ) => {
    const res = await doctorApi.completeAppointment(appointmentId, {
      consultationNotes: notes.trim() || undefined,
      prescription: prescriptionText.trim() || undefined,
      consultationVisibility: options?.consultationVisibility,
      prescriptionVisibility: options?.prescriptionVisibility,
    });

    if (res.success) {
      if (options?.saveStructuredCareNote && notes.trim() && activeCompletingAppointment) {
        await careApi
          .createConsultationNote({
            patientId: activeCompletingAppointment.patientId,
            appointmentId,
            consultationDate: activeCompletingAppointment.appointmentDate.slice(0, 10),
            summary: notes.trim(),
            recommendations: prescriptionText.trim() || undefined,
            visibility: options.consultationVisibility,
          })
          .catch((careErr) => {
            console.warn('Structured care consultation sync skipped:', careErr);
          });
      }

      setFeedbackMessage('Consultation record updated and marked as completed!');
      await loadDoctorData();
      setTimeout(() => setFeedbackMessage(null), 5000);
    }
  };

  // Accept / Reject pending appointment request
  const handleRespondAppointmentRequest = async (
    appointmentId: string,
    action: 'accept' | 'reject',
    reasonText?: string
  ) => {
    setErrorBanner(null);
    setRespondingAppointmentId(appointmentId);
    try {
      await doctorApi.respondToAppointmentRequest(appointmentId, {
        action,
        rejectionReason: reasonText?.trim() || undefined,
      });
      setRejectingAppointment(null);
      setRejectionReason('');
      setFeedbackMessage(
        action === 'accept'
          ? 'Appointment request accepted and patient notified.'
          : 'Appointment request declined and patient notified.'
      );
      await loadDoctorData();
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch (err: unknown) {
      setErrorBanner(
        getAuthErrorMessage(err, 'Unable to update appointment request.')
      );
    } finally {
      setRespondingAppointmentId(null);
    }
  };

  // Doctor schedule & reschedule handlers
  const handleScheduleDoctorAppointment = async (
    payload: DoctorScheduleAppointmentRequest
  ) => {
    setSavingAppointment(true);
    setAppointmentModalError(null);
    try {
      await doctorApi.scheduleDoctorAppointment(payload);
      setShowScheduleAppointmentModal(false);
      setFeedbackMessage('Appointment scheduled and patient notified.');
      await loadDoctorData();
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch (err: unknown) {
      setAppointmentModalError(
        getAuthErrorMessage(err, 'Unable to schedule appointment.')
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
      setFeedbackMessage('Appointment rescheduled and patient notified.');
      await loadDoctorData();
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch (err: unknown) {
      setAppointmentModalError(
        getAuthErrorMessage(err, 'Unable to reschedule appointment.')
      );
    } finally {
      setSavingAppointment(false);
    }
  };

  // Cancel appointment handler
  const handleCancelSubmit = async () => {
    if (!cancelingAppointment) return;
    setErrorBanner(null);
    setIsCanceling(true);
    try {
      await doctorApi.cancelAppointment(cancelingAppointment.id, {
        cancelReason: cancelReason.trim() || undefined,
      });
      setFeedbackMessage('Appointment cancelled and patient notified.');
      setCancelingAppointment(null);
      setCancelReason('');
      await loadDoctorData();
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch (err: unknown) {
      setErrorBanner(
        getAuthErrorMessage(err, 'Unable to cancel appointment.')
      );
    } finally {
      setIsCanceling(false);
    }
  };

  // Accept/Decline Primary Doctor Request
  const handlePrimaryResponse = async (
    requestId: string,
    action: 'accept' | 'decline',
    reason?: string
  ) => {
    setErrorBanner(null);
    try {
      const res = await doctorApi.respondToPrimaryRequest(requestId, {
        action,
        reason: reason?.trim() || undefined,
      });
      if (res.success) {
        setFeedbackMessage(
          action === 'accept'
            ? 'Primary doctor request accepted!'
            : 'Primary doctor request declined.'
        );
        setDecliningRequestId(null);
        setDeclineReason('');
        loadDoctorData();
        setTimeout(() => setFeedbackMessage(null), 5000);
      }
    } catch (err: unknown) {
      const axiosErr = err as {
        userFriendlyMessage?: string;
        response?: { data?: { error?: string; message?: string } };
      };
      setErrorBanner(
        axiosErr?.response?.data?.error ||
        axiosErr?.response?.data?.message ||
        axiosErr?.userFriendlyMessage ||
        'Unable to process primary doctor request.'
      );
      setDecliningRequestId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center">
        <svg className="animate-spin w-8 h-8 text-emerald-500" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans transition-colors duration-200">
      {/* ── Left Sidebar ───────────────────────────────────── */}
      <DoctorSidebar
        isOpen={isSidebarOpen}
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        onClose={() => setIsSidebarOpen(false)}
        dashboard={dashboard}
        pendingPrimaryCount={primaryRequests.length}
        unreadNotificationCount={unreadNotificationCount}
        onLogout={logout}
      />

      {/* ── Main Layout Wrapper (shifted right on desktop) ─── */}
      <div className="lg:pl-64 flex flex-col min-h-screen justify-between">
        {/* Top Navbar */}
        <DoctorNavbar
          onOpenSidebar={() => setIsSidebarOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          notificationCount={unreadNotificationCount}
          onOpenNotifications={() => setActiveTab('notifications')}
          dashboard={dashboard}
          onLogout={logout}
        />

        {/* Main Workspace Area */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 w-full flex-1 space-y-7">
          {errorBanner && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-bold flex items-center justify-between">
              <span>⚠️ {errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>
          )}
          {/* Feedback Banner */}
          {feedbackMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-bold flex items-center justify-between shadow-2xs animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <span>✨</span>
                <span>{feedbackMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                className="text-xs text-emerald-600 dark:text-emerald-400 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* ── 1. Page Header (Greeting + Date) ──────────────── */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-primary)]/70 pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
                {greetingText}, Dr. {dashboard?.name || 'Practitioner'} 👋
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                Here's an overview of your appointments, patients and important updates.
              </p>
            </div>

            <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)] text-xs font-bold text-[var(--text-secondary)] self-start sm:self-auto shadow-2xs flex items-center gap-2">
              <span className="text-emerald-600 dark:text-emerald-400">📅</span>
              <span>{formattedTodayDate}</span>
            </div>
          </div>

          {/* ── 2. Summary Stats Row ──────────────────────────── */}
          <DoctorSummaryStats
            todayAppointmentsCount={todayAppointments.length}
            totalPatientsCount={activePrimaryPatientsCount}
            pendingConsultationsCount={scheduledAppointmentsCount}
            primaryRequestsCount={primaryRequests.length}
            loading={loadingData}
          />

          {/* ── 3. Quick Actions Bar ──────────────────────────── */}
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] p-3.5 shadow-2xs flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-black text-[var(--text-muted)] uppercase tracking-wider px-2 shrink-0">
              Quick Actions:
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('appointments')}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] transition cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span>📅</span> All Appointments
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('primary_requests')}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] transition cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span>👩‍⚕️</span> Primary Requests{primaryRequests.length > 0 ? ` (${primaryRequests.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('patients')}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] transition cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span>👥</span> Patient Records
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedTestsPatientId('');
                setActiveTab('tests');
              }}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] transition cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span>🧪</span> Tests &amp; Scans
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCarePatientId('');
                setActiveTab('care');
              }}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] transition cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span>💊</span> Care &amp; Prescriptions
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] transition cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span>🕒</span> Clinic Hours
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] transition cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <span>🚨</span> Patient Inquiries & Reports
            </button>
          </div>

          {/* ── 4. Main Multi-Column Content Area ─────────────── */}
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
              {/* Left Column: Today's Appointments & Upcoming (col-span-8) */}
              <div className="lg:col-span-8 space-y-7">
                {/* Today's Appointments Card */}
                <DoctorTodaysAppointments
                  appointments={todayAppointments}
                  loading={loadingData}
                  respondingAppointmentId={respondingAppointmentId}
                  onAcceptRequest={(apt) =>
                    void handleRespondAppointmentRequest(apt.id, 'accept')
                  }
                  onRejectRequest={(apt) => {
                    setRejectingAppointment(apt);
                    setRejectionReason('');
                  }}
                  onRescheduleAppointment={(apt) => {
                    setAppointmentModalError(null);
                    setReschedulingAppointment(apt);
                  }}
                  onOpenCompleteModal={(apt) => setActiveCompletingAppointment(apt)}
                  onCancelAppointment={(apt) => setCancelingAppointment(apt)}
                  onViewAll={() => setActiveTab('appointments')}
                />

                {/* Upcoming Appointments Card */}
                <DoctorUpcomingAppointments
                  appointments={upcomingAppointments}
                  loading={loadingData}
                  respondingAppointmentId={respondingAppointmentId}
                  onAcceptRequest={(apt) =>
                    void handleRespondAppointmentRequest(apt.id, 'accept')
                  }
                  onRejectRequest={(apt) => {
                    setRejectingAppointment(apt);
                    setRejectionReason('');
                  }}
                  onRescheduleAppointment={(apt) => {
                    setAppointmentModalError(null);
                    setReschedulingAppointment(apt);
                  }}
                  onScheduleNew={() => {
                    setAppointmentModalError(null);
                    setShowScheduleAppointmentModal(true);
                  }}
                  onOpenCompleteModal={(apt) => setActiveCompletingAppointment(apt)}
                  onCancelAppointment={(apt) => setCancelingAppointment(apt)}
                  onViewAll={() => setActiveTab('appointments')}
                />
              </div>

              {/* Right Column: Alerts, Primary Requests & Schedule (col-span-4) */}
              <div className="lg:col-span-4 space-y-7">
                <DoctorAlertsPanel
                  primaryRequests={primaryRequests}
                  dashboard={dashboard}
                  loading={loadingData}
                  onAcceptPrimaryRequest={(reqId) => handlePrimaryResponse(reqId, 'accept')}
                  onDeclinePrimaryRequest={(reqId) => setDecliningRequestId(reqId)}
                  onRefreshRequests={loadDoctorData}
                  onManageAllRequests={() => setActiveTab('primary_requests')}
                />
              </div>
            </div>
          )}

          {/* ── Tab 2: All Appointments ───────────────────────── */}
          {activeTab === 'appointments' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
                  <span>📅</span> All Doctor Consultations ({appointments.length})
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAppointmentModalError(null);
                      setShowScheduleAppointmentModal(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                  >
                    + Schedule Appointment
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('dashboard')}
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer px-2"
                  >
                    ← Back to Dashboard
                  </button>
                </div>
              </div>

              {/* Status Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'pending', label: 'Pending Requests' },
                    { key: 'upcoming', label: 'Confirmed / Scheduled' },
                    { key: 'completed', label: 'Completed' },
                    { key: 'closed', label: 'Cancelled / Declined' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setAppointmentTabFilter(item.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${appointmentTabFilter === item.key
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:border-emerald-400'
                      }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {filteredTabAppointments.length === 0 ? (
                <div className="p-10 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
                  No consultation records match the current filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredTabAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-[var(--text-primary)]">
                            {apt.patientName || 'Patient'}
                          </h4>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${apt.status === 'scheduled' || apt.status === 'confirmed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : apt.status === 'pending'
                                ? 'bg-amber-100 text-amber-700'
                                : apt.status === 'rescheduled'
                                  ? 'bg-violet-100 text-violet-700'
                                  : apt.status === 'completed'
                                    ? 'bg-blue-100 text-blue-700'
                                    : 'bg-rose-100 text-rose-700'
                              }`}
                          >
                            {apt.status.toUpperCase()}
                          </span>
                          {apt.consultationMode && (
                            <span className="text-[11px] text-[var(--text-muted)]">
                              • {apt.consultationMode === 'online' ? 'Online' : 'In-Person'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          📅 {new Date(apt.appointmentDate).toLocaleDateString()} at {apt.timeSlot}
                          {apt.patientPregnancyWeek !== undefined ? ` • 🤰 Week ${apt.patientPregnancyWeek}` : ''}
                        </p>
                        {apt.reason && (
                          <p className="text-xs text-[var(--text-muted)]">
                            Reason: {apt.reason}
                          </p>
                        )}
                        {apt.rejectionReason && apt.status === 'rejected' && (
                          <p className="text-xs text-rose-600 dark:text-rose-400">
                            Decline reason: {apt.rejectionReason}
                          </p>
                        )}
                        {apt.cancelReason && apt.status === 'cancelled' && (
                          <p className="text-xs text-rose-600 dark:text-rose-400">
                            Cancellation reason: {apt.cancelReason}
                          </p>
                        )}
                        {apt.consultationNotes && (
                          <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] p-2 rounded-xl mt-1">
                            <strong>Notes:</strong> {apt.consultationNotes}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-end sm:self-center shrink-0">
                        {apt.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              disabled={respondingAppointmentId === apt.id}
                              onClick={() =>
                                void handleRespondAppointmentRequest(apt.id, 'accept')
                              }
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-2xs transition cursor-pointer"
                            >
                              {respondingAppointmentId === apt.id ? 'Updating...' : 'Accept'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAppointmentModalError(null);
                                setReschedulingAppointment(apt);
                              }}
                              className="px-3 py-2 rounded-xl border border-violet-500/30 text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 font-bold text-xs transition cursor-pointer"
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
                              className="px-3 py-2 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-bold text-xs transition cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {(apt.status === 'scheduled' ||
                          apt.status === 'confirmed' ||
                          apt.status === 'rescheduled') && (
                            <>
                              <button
                                type="button"
                                onClick={() => setActiveCompletingAppointment(apt)}
                                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition cursor-pointer"
                              >
                                Complete Record
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAppointmentModalError(null);
                                  setReschedulingAppointment(apt);
                                }}
                                className="px-3 py-2 rounded-xl border border-violet-500/30 text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 font-bold text-xs transition cursor-pointer"
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                onClick={() => setCancelingAppointment(apt)}
                                className="px-3 py-2 rounded-xl border border-[var(--border-primary)] hover:bg-rose-50 hover:text-rose-600 font-bold text-xs text-[var(--text-secondary)] transition cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Tab 3: My Patients Directory (Primary Care) ─── */}
          {activeTab === 'patients' && (
            <div className="animate-in fade-in duration-150">
              <DoctorMyPatientsView
                externalSearchQuery={searchQuery}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            </div>
          )}

          {/* ── Tab 4: Reports & Inquiries ────────────────────── */}
          {activeTab === 'reports' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
                  <span>🚨</span> Reports & Governance Inquiries
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  ← Back to Dashboard
                </button>
              </div>

              <div className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-3">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Clinical Governance & Quality Support</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  PregnaCare adheres to strict clinical excellence standards. Any administrative reviews or patient care feedback handled by governance will be communicated directly to your verified email address.
                </p>
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                  ✓ Your practitioner standing is: <strong>Active & Verified</strong>. No outstanding clinical actions.
                </div>
              </div>
            </div>
          )}

          {/* ── Tab: Primary Doctor Requests ──────────────────── */}
          {activeTab === 'primary_requests' && (
            <DoctorPrimaryRequestsView
              onRequestsChanged={loadDoctorData}
              onManagePatientCare={(patientId) => {
                setSelectedCarePatientId(patientId);
                setActiveTab('care');
              }}
              onManagePatientTests={(patientId) => {
                setSelectedTestsPatientId(patientId);
                setActiveTab('tests');
              }}
            />
          )}

          {/* ── Tab: Care, Prescriptions & Follow-Ups ────────── */}
          {activeTab === 'care' && (
            <DoctorCareManagementView initialPatientId={selectedCarePatientId} />
          )}

          {/* ── Tab: Tests & Scans ────────────────────────────── */}
          {activeTab === 'tests' && (
            <DoctorTestsScansView initialPatientId={selectedTestsPatientId} />
          )}

          {/* ── Tab 5: Doctor Profile & Availability ───────────── */}
          {activeTab === 'profile' && dashboard && (
            <DoctorProfileView
              dashboard={dashboard}
              saving={updatingProfile}
              onUpdateProfile={updateProfile}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* ── Tab 6: Notification Center ───────────────────── */}
          {activeTab === 'notifications' && (
            <DoctorNotificationsView
              onUnreadCountChange={setUnreadNotificationCount}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* ── Tab 7: Authorized Patient Medical Records ─────── */}
          {activeTab === 'records' && (
            <DoctorMedicalRecordsView
              patients={primaryPatients}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* ── Tab 8: Doctor Settings & Push Preferences ─────── */}
          {activeTab === 'settings' && (
            <DoctorSettingsView
              dashboard={dashboard}
              onOpenProfile={() => setActiveTab('profile')}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* ── Tab 9: Doctor Help Center ────────────────────── */}
          {activeTab === 'help' && (
            <DoctorHelpView
              onNavigateTab={(tab) => setActiveTab(tab)}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}
        </main>

        {/* ── Footer ────────────────────────────────────────── */}
        <footer className="border-t border-[var(--border-primary)] bg-[var(--bg-surface)] py-4 text-center text-xs text-[var(--text-muted)]">
          © {new Date().getFullYear()} PregnaCare Health • Verified Doctor Practice Portal
        </footer>
      </div>

      {/* ── Complete Consultation Modal ────────────────────── */}
      {activeCompletingAppointment && (
        <DoctorCompleteConsultationModal
          appointment={activeCompletingAppointment}
          onClose={() => setActiveCompletingAppointment(null)}
          onSubmit={handleSaveConsultation}
        />
      )}

      {/* ── Schedule / Reschedule Appointment Modal ────────── */}
      {(showScheduleAppointmentModal || reschedulingAppointment) && (
        <DoctorScheduleAppointmentModal
          patient={
            reschedulingAppointment
              ? {
                patientId: reschedulingAppointment.patientId,
                patientName: reschedulingAppointment.patientName || 'Patient',
                sharePregnancyDetails:
                  reschedulingAppointment.patientPregnancyWeek !== undefined,
                pregnancyWeek: reschedulingAppointment.patientPregnancyWeek,
                trimester: reschedulingAppointment.patientTrimester,
              }
              : null
          }
          patientOptions={schedulePatientOptions}
          doctorAvailability={dashboard?.application?.availability}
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

      {/* ── Reject Pending Appointment Request Modal ─────────── */}
      {rejectingAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Decline Request from {rejectingAppointment.patientName || 'Patient'}?
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Requested slot: <strong>{rejectingAppointment.timeSlot}</strong> on{' '}
              {new Date(rejectingAppointment.appointmentDate).toLocaleDateString()}
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Optional reason (e.g., Clinic unavailable at this time, please pick afternoon)..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-rose-500 placeholder:text-[var(--text-muted)]"
            />
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={respondingAppointmentId === rejectingAppointment.id}
                onClick={() => setRejectingAppointment(null)}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
              >
                Back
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
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {respondingAppointmentId === rejectingAppointment.id
                  ? 'Declining...'
                  : 'Confirm Decline'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Cancel Appointment Modal ───────────────────────── */}
      {cancelingAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Cancel Appointment with {cancelingAppointment.patientName || 'Patient'}?
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Slot: <strong>{cancelingAppointment.timeSlot}</strong> on{' '}
              {new Date(cancelingAppointment.appointmentDate).toLocaleDateString()}
            </p>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation (e.g., Emergency surgery, clinic reschedule)..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-rose-500 placeholder:text-[var(--text-muted)]"
            />
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCancelingAppointment(null)}
                disabled={isCanceling}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
              >
                Keep
              </button>
              <button
                type="button"
                onClick={handleCancelSubmit}
                disabled={isCanceling}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {isCanceling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Decline Primary Doctor Request Modal ───────────── */}
      {decliningRequestId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Decline Primary Doctor Request?
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Optionally provide a reason (e.g., patient capacity full, out of service area):
            </p>
            <textarea
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason for declining..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-rose-500 placeholder:text-[var(--text-muted)]"
            />
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDecliningRequestId(null)}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePrimaryResponse(decliningRequestId, 'decline', declineReason)
                }
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboardPage;