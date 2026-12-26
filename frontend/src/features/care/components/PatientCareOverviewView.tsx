import React, { useEffect, useMemo, useState } from 'react';
import { getFriendlyErrorMessage, notify } from '@/shared/utils/notify';
import { useNavigate } from 'react-router-dom';
import type { Appointment, VerifiedDoctor } from '@/features/doctor/types/doctor.types';
import { useCare } from '../hooks/useCare';
import { careApi } from '../api/care.api';
import type {
  CareDoctorSummary,
  CareHistoryEventType,
  CareHistoryItem,
  ConsultationNote,
  FollowUpRecommendation,
  FollowUpStatus,
  Prescription,
} from '../types/care.types';
import { PrescriptionDocumentPreviewModal } from './PrescriptionDocumentPreviewModal';

interface PatientCareOverviewViewProps {
  onFindDoctor: () => void;
  onViewAppointments: () => void;
  onViewSchedule: () => void;
  onViewTests: () => void;
  onViewDoctorProfile: (doctor: VerifiedDoctor, isPrimary?: boolean) => void;
  onBookAppointment: (doctor: VerifiedDoctor) => void;
}

type CareSectionTab =
  | 'overview'
  | 'consultations'
  | 'prescriptions'
  | 'follow_ups'
  | 'history';

const formatDate = (value?: string | Date | null): string => {
  if (!value) return 'Not specified';
  try {
    return new Date(value).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return String(value);
  }
};

const toVerifiedDoctor = (doc: CareDoctorSummary): VerifiedDoctor => ({
  id: doc.id,
  userId: doc.userId,
  name: doc.name,
  fullName: doc.fullName,
  specialization: doc.specialization,
  qualification: doc.qualification,
  experience: doc.experience,
  registrationNumber: '',
  consultationFee: doc.consultationFee ?? 0,
  clinicName: doc.clinicName,
  clinicAddress: doc.clinicAddress,
  profileImage: doc.profileImage,
  availability: doc.availability ?? { days: [], startTime: '', endTime: '' },
  isVerified: true,
  phone: doc.phone,
});

const APPOINTMENT_TYPE_LABELS: Record<string, string> = {
  consultation: 'Consultation',
  antenatal_checkup: 'Antenatal Checkup',
  follow_up: 'Follow-Up Visit',
  emergency: 'Urgent Care',
};

const FOLLOW_UP_STATUS_STYLES: Record<FollowUpStatus, string> = {
  pending:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  scheduled:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
  completed:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  cancelled:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
};

const HISTORY_EVENT_META: Record<
  CareHistoryEventType,
  { icon: string; badgeClass: string; label: string }
> = {
  consultation_completed: {
    icon: '🩺',
    badgeClass:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    label: 'Consultation Completed',
  },
  consultation_note: {
    icon: '📝',
    badgeClass:
      'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300',
    label: 'Consultation Note Shared',
  },
  prescription: {
    icon: '💊',
    badgeClass:
      'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300',
    label: 'Prescription Shared',
  },
  test_completed: {
    icon: '🧪',
    badgeClass:
      'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
    label: 'Test Completed',
  },
  test_results: {
    icon: '📄',
    badgeClass:
      'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300',
    label: 'Test Results Available',
  },
  follow_up: {
    icon: '🔁',
    badgeClass:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    label: 'Follow-Up Recommendation',
  },
};

export const PatientCareOverviewView: React.FC<
  PatientCareOverviewViewProps
> = ({
  onFindDoctor,
  onViewAppointments,
  onViewSchedule,
  onViewTests,
  onViewDoctorProfile,
  onBookAppointment,
}) => {
    const navigate = useNavigate();
    const {
      overview,
      loading,
      actionLoadingId,
      error,
      loadCareOverview,
      markFollowUpCompleted,
      addFollowUpToSchedule,
      dismissError,
    } = useCare();

    const [activeSection, setActiveSection] = useState<CareSectionTab>('overview');
    const [rxSubTab, setRxSubTab] = useState<'active' | 'historical'>('active');
    const [selectedAppointment, setSelectedAppointment] =
      useState<Appointment | null>(null);
    const [selectedConsultation, setSelectedConsultation] =
      useState<ConsultationNote | null>(null);
    const [selectedPrescription, setSelectedPrescription] =
      useState<Prescription | null>(null);
    const [previewDocRx, setPreviewDocRx] = useState<Prescription | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    useEffect(() => {
      void loadCareOverview();
    }, [loadCareOverview]);

    const showNotice = (msg: string) => {
      setFeedback(msg);
      setTimeout(() => setFeedback(null), 4000);
    };

  const handleDownloadRxDocument = async (rx: Prescription) => {
    try {
      const { blob, fileName } = await careApi.fetchPatientPrescriptionDocBlob(
        rx.id,
        'attachment'
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        fileName ||
        rx.document?.originalFileName ||
        `prescription-${rx.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      notify.error(
        getFriendlyErrorMessage(err, 'Unable to download prescription document.')
      );
    }
  };

    const handleScheduleFollowUp = async (followUp: FollowUpRecommendation) => {
      const res = await addFollowUpToSchedule(followUp.id);
      if (scheduleCareFollowUpSuccess(res)) {
        showNotice('Follow-up reminder linked to your Pregnancy Schedule.');
      }
    };

    const handleCompleteFollowUp = async (followUp: FollowUpRecommendation) => {
      const res = await markFollowUpCompleted(followUp.id);
      if (scheduleCareFollowUpSuccess(res)) {
        showNotice('Follow-up marked as completed.');
      }
    };

    const handleHistoryAction = (item: CareHistoryItem) => {
      if (item.linkTarget === 'appointments') {
        onViewAppointments();
        return;
      }
      if (item.linkTarget === 'tests') {
        onViewTests();
        return;
      }
      if (item.linkTarget === 'care_consultations') {
        const found = overview?.consultationNotes.find(
          (n) => n.id === item.sourceId
        );
        if (found) setSelectedConsultation(found);
        else setActiveSection('consultations');
        return;
      }
      if (item.linkTarget === 'care_prescriptions') {
        const allRx = [
          ...(overview?.prescriptions.active ?? []),
          ...(overview?.prescriptions.historical ?? []),
        ];
        const found = allRx.find((r) => r.id === item.sourceId);
        if (found) setSelectedPrescription(found);
        else setActiveSection('prescriptions');
        return;
      }
      setActiveSection('follow_ups');
    };

    const pendingFollowUpCount = useMemo(
      () =>
        (overview?.followUpRecommendations ?? []).filter(
          (f) => f.status === 'pending' || f.status === 'scheduled'
        ).length,
      [overview]
    );

    const displayedPrescriptions = useMemo(() => {
      if (!overview) return [];
      return rxSubTab === 'active'
        ? overview.prescriptions.active
        : overview.prescriptions.historical;
    }, [overview, rxSubTab]);

    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
              Care Overview
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Your care team, upcoming visits, shared consultation summaries, prescriptions, and follow-up plan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard/care-journey')}
              className="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
            >
              Full Care Journey →
            </button>
            <button
              type="button"
              onClick={() => void loadCareOverview()}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={onViewSchedule}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
            >
              Open Schedule
            </button>
            <button
              type="button"
              onClick={onViewAppointments}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              My Appointments
            </button>
          </div>
        </div>

        {/* Feedback / Error Banners */}
        {feedback && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="cursor-pointer font-black"
            >
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={dismissError}
              className="cursor-pointer font-black"
            >
              ✕
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && !overview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)] animate-pulse"
                />
              ))}
            </div>
            <div className="h-44 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] animate-pulse" />
            <div className="h-60 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] animate-pulse" />
          </div>
        )}

        {overview && (
          <>
            {/* Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Upcoming Visits
                </p>
                <p className="text-2xl font-black text-[var(--text-primary)] mt-1">
                  {overview.upcomingAppointments.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Shared Notes
                </p>
                <p className="text-2xl font-black text-[var(--text-primary)] mt-1">
                  {overview.consultationNotes.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Active Prescriptions
                </p>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  {overview.prescriptions.active.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Open Follow-Ups
                </p>
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                  {pendingFollowUpCount}
                </p>
              </div>
            </div>

            {/* Section Switch Tabs */}
            <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]">
              {(
                [
                  { id: 'overview', label: 'All Care Sections' },
                  {
                    id: 'consultations',
                    label: `Consultations (${overview.consultationNotes.length})`,
                  },
                  {
                    id: 'prescriptions',
                    label: `Prescriptions (${overview.prescriptions.active.length + overview.prescriptions.historical.length})`,
                  },
                  {
                    id: 'follow_ups',
                    label: `Follow-Ups (${overview.followUpRecommendations.length})`,
                  },
                  {
                    id: 'history',
                    label: `Care History (${overview.careHistory.length})`,
                  },
                ] as Array<{ id: CareSectionTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${activeSection === tab.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* ── A. PRIMARY DOCTOR & CARE TEAM + B. UPCOMING APPOINTMENTS ── */}
            {activeSection === 'overview' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Primary Doctor Card */}
                <div className="xl:col-span-6 space-y-4">
                  <div className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-black text-[var(--text-primary)]">
                        Primary Care Physician
                      </h2>
                      {overview.primaryDoctor && (
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          Primary Doctor
                        </span>
                      )}
                    </div>

                    {overview.primaryDoctor ? (
                      <div className="space-y-4">
                        <div className="flex items-start gap-4">
                          {overview.primaryDoctor.profileImage ? (
                            <img
                              src={overview.primaryDoctor.profileImage}
                              alt={overview.primaryDoctor.fullName}
                              className="w-16 h-16 rounded-2xl object-cover border border-emerald-500/30 shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-black text-2xl flex items-center justify-center shrink-0">
                              {overview.primaryDoctor.fullName
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0 space-y-1">
                            <h3 className="text-lg font-black text-[var(--text-primary)] truncate">
                              {overview.primaryDoctor.fullName}
                            </h3>
                            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              {overview.primaryDoctor.specialization}
                              {overview.primaryDoctor.qualification
                                ? ` • ${overview.primaryDoctor.qualification}`
                                : ''}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {overview.primaryDoctor.experience > 0
                                ? `${overview.primaryDoctor.experience} years experience • `
                                : ''}
                              {overview.primaryDoctor.clinicName}
                            </p>
                            {overview.primaryDoctor.clinicAddress && (
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {overview.primaryDoctor.clinicAddress}
                              </p>
                            )}
                            {overview.primaryDoctor.phone && (
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                Clinic Contact: {overview.primaryDoctor.phone}
                              </p>
                            )}
                            {overview.primaryDoctor.availability?.days?.length ? (
                              <p className="text-[11px] text-[var(--text-muted)]">
                                Available:{' '}
                                {overview.primaryDoctor.availability.days.join(
                                  ', '
                                )}{' '}
                                ({overview.primaryDoctor.availability.startTime} –{' '}
                                {overview.primaryDoctor.availability.endTime})
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {overview.primaryDoctor.upcomingAppointment && (
                          <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <p className="font-bold text-emerald-800 dark:text-emerald-200">
                                Next Visit With Primary Doctor
                              </p>
                              <p className="text-emerald-700 dark:text-emerald-300 mt-0.5">
                                {formatDate(
                                  overview.primaryDoctor.upcomingAppointment
                                    .appointmentDate
                                )}{' '}
                                at{' '}
                                {
                                  overview.primaryDoctor.upcomingAppointment
                                    .timeSlot
                                }
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedAppointment(
                                  overview.primaryDoctor!.upcomingAppointment!
                                )
                              }
                              className="px-3 py-1.5 rounded-xl bg-white dark:bg-[var(--bg-card)] border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer shrink-0"
                            >
                              View Visit
                            </button>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              onViewDoctorProfile(
                                toVerifiedDoctor(overview.primaryDoctor!),
                                true
                              )
                            }
                            className="px-4 py-2 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] cursor-pointer transition"
                          >
                            View Doctor Profile
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onBookAppointment(
                                toVerifiedDoctor(overview.primaryDoctor!)
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition"
                          >
                            Book Appointment
                          </button>
                        </div>
                      </div>
                    ) : overview.pendingPrimaryDoctor ? (
                      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                        <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
                          Primary Doctor Request Pending
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Awaiting confirmation from{' '}
                          <strong>
                            {overview.pendingPrimaryDoctor.doctor.fullName}
                          </strong>{' '}
                          ({overview.pendingPrimaryDoctor.doctor.specialization}).
                        </p>
                        <button
                          type="button"
                          onClick={onFindDoctor}
                          className="px-3.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 text-xs font-bold text-amber-800 dark:text-amber-200 cursor-pointer"
                        >
                          Browse Verified Doctors
                        </button>
                      </div>
                    ) : (
                      <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-primary)] text-center space-y-2.5">
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                          No Primary Doctor Assigned Yet
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Choose a verified OB-GYN or maternal care specialist to coordinate your ongoing prenatal care.
                        </p>
                        <button
                          type="button"
                          onClick={onFindDoctor}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition"
                        >
                          Find a Doctor
                        </button>
                      </div>
                    )}

                    {overview.otherTreatingDoctors.length > 0 && (
                      <div className="pt-3 border-t border-[var(--border-primary)] space-y-2.5">
                        <p className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                          Other Treating Doctors
                        </p>
                        <div className="space-y-2">
                          {overview.otherTreatingDoctors.map((doc) => (
                            <div
                              key={doc.userId}
                              className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                                    {doc.fullName}
                                  </span>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[var(--text-secondary)]">
                                    Treating Doctor
                                  </span>
                                </div>
                                <p className="text-[11px] text-[var(--text-muted)] truncate">
                                  {doc.specialization} • {doc.clinicName}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  onViewDoctorProfile(
                                    toVerifiedDoctor(doc),
                                    false
                                  )
                                }
                                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-[11px] font-bold text-[var(--text-primary)] shrink-0 cursor-pointer"
                              >
                                Profile
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Upcoming Appointments Card */}
                <div className="xl:col-span-6">
                  <div className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-4 h-full flex flex-col">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-base font-black text-[var(--text-primary)]">
                          Upcoming Appointments
                        </h2>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Scheduled visits synced with your appointments module
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onViewAppointments}
                        className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Manage All →
                      </button>
                    </div>

                    {overview.upcomingAppointments.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center p-6 rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-primary)] text-center space-y-2.5">
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                          No Upcoming Appointments
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Schedule a checkup with your primary doctor or another specialist whenever you are ready.
                        </p>
                        <button
                          type="button"
                          onClick={onFindDoctor}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Book Appointment
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {overview.upcomingAppointments.slice(0, 4).map((apt) => (
                          <div
                            key={apt.id}
                            className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-black text-[var(--text-primary)]">
                                  {apt.doctorName || 'Doctor'}
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                  {APPOINTMENT_TYPE_LABELS[
                                    apt.appointmentType || 'consultation'
                                  ] || 'Consultation'}
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300">
                                  {apt.consultationMode === 'online'
                                    ? 'Online'
                                    : 'In-Person'}
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-secondary)]">
                                {formatDate(apt.appointmentDate)} • {apt.timeSlot}
                              </p>
                              {apt.doctorClinicName && (
                                <p className="text-[11px] text-[var(--text-muted)] truncate">
                                  {apt.doctorClinicName}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                                {apt.status}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedAppointment(apt)}
                                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                              >
                                Details
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── C. CONSULTATION NOTES SHARED WITH PATIENT ───────── */}
            {(activeSection === 'overview' ||
              activeSection === 'consultations') && (
                <section className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-black text-[var(--text-primary)]">
                        Consultation Notes Shared With You
                      </h2>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Only clinical summaries and guidance explicitly shared by your doctors appear here.
                      </p>
                    </div>
                  </div>

                  {overview.consultationNotes.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
                      No consultation summaries have been shared with you yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {overview.consultationNotes.map((note) => (
                        <div
                          key={note.id}
                          className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-2.5 flex flex-col justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-black text-[var(--text-primary)]">
                                  {note.doctorName || 'Doctor'}
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {formatDate(note.consultationDate)}
                                  {note.doctorSpecialization
                                    ? ` • ${note.doctorSpecialization}`
                                    : ''}
                                </p>
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                Shared Note
                              </span>
                            </div>

                            <p className="text-xs text-[var(--text-primary)] line-clamp-3">
                              {note.summary}
                            </p>

                            {note.diagnosis && (
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                <strong>Diagnosis:</strong> {note.diagnosis}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedConsultation(note)}
                            className="self-start px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-emerald-600 dark:text-emerald-400 cursor-pointer"
                          >
                            Read Full Consultation Note
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

            {/* ── D. PRESCRIPTIONS (ACTIVE VS HISTORICAL) ────────── */}
            {(activeSection === 'overview' ||
              activeSection === 'prescriptions') && (
                <section className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-black text-[var(--text-primary)]">
                        Prescriptions
                      </h2>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Published prescriptions shared by your care team
                      </p>
                    </div>

                    <div className="flex gap-2 bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--border-primary)] self-start">
                      <button
                        type="button"
                        onClick={() => setRxSubTab('active')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${rxSubTab === 'active'
                          ? 'bg-emerald-600 text-white'
                          : 'text-[var(--text-secondary)]'
                          }`}
                      >
                        Active ({overview.prescriptions.active.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setRxSubTab('historical')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${rxSubTab === 'historical'
                          ? 'bg-emerald-600 text-white'
                          : 'text-[var(--text-secondary)]'
                          }`}
                      >
                        Historical ({overview.prescriptions.historical.length})
                      </button>
                    </div>
                  </div>

                  {displayedPrescriptions.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
                      No {rxSubTab} prescriptions shared yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {displayedPrescriptions.map((rx) => (
                        <div
                          key={rx.id}
                          className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-[var(--text-primary)]">
                                  Prescribed by {rx.doctorName || 'Doctor'}
                                </span>
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                                  {rx.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                Date: {formatDate(rx.prescriptionDate)}
                                {rx.appointmentId
                                  ? ' • Linked to consultation visit'
                                  : ''}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedPrescription(rx)}
                                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                              >
                                View Details
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewDocRx(rx)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                              >
                                {rx.document ? 'View File' : 'View Rx Sheet'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDownloadRxDocument(rx)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                              >
                                Download PDF
                              </button>
                            </div>
                          </div>

                          {rx.status === 'cancelled' && rx.discontinueReason && (
                            <p className="text-xs text-rose-600 dark:text-rose-400">
                              Discontinued: {rx.discontinueReason}
                            </p>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {rx.medications.map((med, idx) => (
                              <div
                                key={`${rx.id}-med-${idx}`}
                                className={`p-3 rounded-xl border text-xs space-y-1 ${med.status === 'discontinued'
                                  ? 'border-rose-300 bg-rose-50/40 dark:border-rose-900 dark:bg-rose-950/20'
                                  : 'bg-[var(--bg-card)] border-[var(--border-primary)]'
                                  }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-black text-[var(--text-primary)]">
                                    {med.medicationName} — {med.dosage}
                                  </p>
                                  {med.status === 'discontinued' && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                                      Discontinued
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                  Frequency: {med.frequency} • Route:{' '}
                                  {(med.route || 'oral').replace(/_/g, ' ')} • Duration:{' '}
                                  {med.duration}
                                  {med.mealTiming
                                    ? ` • ${med.mealTiming.replace(/_/g, ' ')}`
                                    : ''}
                                </p>
                                {med.instructions && (
                                  <p className="text-[11px] text-[var(--text-muted)]">
                                    {med.instructions}
                                  </p>
                                )}
                                {med.status === 'discontinued' &&
                                  med.discontinueReason && (
                                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                                      Discontinued reason: {med.discontinueReason}
                                    </p>
                                  )}
                              </div>
                            ))}
                          </div>

                          {rx.generalInstructions && (
                            <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-card)] p-3 rounded-xl border border-[var(--border-primary)]">
                              <strong>Instructions:</strong>{' '}
                              {rx.generalInstructions}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

            {/* ── E. FOLLOW-UP RECOMMENDATIONS ───────────────────── */}
            {(activeSection === 'overview' ||
              activeSection === 'follow_ups') && (
                <section className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-black text-[var(--text-primary)]">
                        Follow-Up Recommendations
                      </h2>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Doctor-shared next steps synced with your Pregnancy Schedule
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onViewSchedule}
                      className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      View in Schedule →
                    </button>
                  </div>

                  {overview.followUpRecommendations.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
                      No follow-up recommendations shared yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {overview.followUpRecommendations.map((fu) => (
                        <div
                          key={fu.id}
                          className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-3 flex flex-col justify-between"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-black text-[var(--text-primary)]">
                                {fu.title}
                              </h3>
                              <span
                                className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border shrink-0 ${FOLLOW_UP_STATUS_STYLES[fu.status]}`}
                              >
                                {fu.status}
                              </span>
                            </div>

                            <p className="text-[11px] text-[var(--text-muted)]">
                              By {fu.doctorName || 'Doctor'}
                              {fu.recommendedDate
                                ? ` • Target: ${formatDate(fu.recommendedDate)}`
                                : fu.timeframe
                                  ? ` • Timeframe: ${fu.timeframe}`
                                  : ''}
                            </p>

                            {fu.description && (
                              <p className="text-xs text-[var(--text-secondary)]">
                                {fu.description}
                              </p>
                            )}

                            {fu.testName && (
                              <p className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                                Related Test: {fu.testName}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-primary)]">
                            {fu.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => void handleScheduleFollowUp(fu)}
                                disabled={actionLoadingId === fu.id}
                                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                {actionLoadingId === fu.id
                                  ? 'Scheduling...'
                                  : 'Add to Schedule'}
                              </button>
                            )}

                            {(fu.status === 'pending' ||
                              fu.status === 'scheduled') && (
                                <button
                                  type="button"
                                  onClick={() => void handleCompleteFollowUp(fu)}
                                  disabled={actionLoadingId === fu.id}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                                >
                                  {actionLoadingId === fu.id
                                    ? 'Saving...'
                                    : 'Mark Completed'}
                                </button>
                              )}

                            {fu.scheduleItemId && (
                              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                ✓ Linked to Schedule
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

            {/* ── F. CARE HISTORY TIMELINE ───────────────────────── */}
            {(activeSection === 'overview' || activeSection === 'history') && (
              <section className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-4">
                <div>
                  <h2 className="text-base font-black text-[var(--text-primary)]">
                    Care History Timeline
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Chronological record of your consultations, shared summaries, prescriptions, completed tests, and follow-ups (newest first)
                  </p>
                </div>

                {overview.careHistory.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-primary)] text-center text-xs text-[var(--text-secondary)]">
                    Your care timeline will populate automatically as appointments, consultations, prescriptions, and tests are completed.
                  </div>
                ) : (
                  <div className="space-y-3 border-l-2 border-emerald-200 dark:border-emerald-800/70 pl-4 ml-2">
                    {overview.careHistory.map((item) => {
                      const meta = HISTORY_EVENT_META[item.eventType];
                      return (
                        <div
                          key={item.id}
                          className="relative p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${meta.badgeClass}`}
                              >
                                {meta.icon} {meta.label}
                              </span>
                              <span className="text-[11px] text-[var(--text-muted)]">
                                {formatDate(item.date)}
                              </span>
                            </div>
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                              {item.status.replace(/_/g, ' ')}
                            </span>
                          </div>

                          <h3 className="text-xs font-black text-[var(--text-primary)]">
                            {item.title}
                          </h3>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Provider: <strong>{item.providerName}</strong>
                            {item.providerSpecialization
                              ? ` (${item.providerSpecialization})`
                              : ''}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                            {item.description}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleHistoryAction(item)}
                            className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer pt-0.5"
                          >
                            View Details →
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {/* ── Appointment Details Modal ─────────────────────────────── */}
        {selectedAppointment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
              <div className="flex items-start justify-between border-b border-[var(--border-primary)] pb-3">
                <div>
                  <h3 className="text-base font-black text-[var(--text-primary)]">
                    Appointment Details
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {selectedAppointment.doctorName} •{' '}
                    {selectedAppointment.doctorSpecialization}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAppointment(null)}
                  className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <p>
                  <strong>Date &amp; Time:</strong>{' '}
                  {formatDate(selectedAppointment.appointmentDate)} at{' '}
                  {selectedAppointment.timeSlot}
                </p>
                <p>
                  <strong>Type:</strong>{' '}
                  {APPOINTMENT_TYPE_LABELS[
                    selectedAppointment.appointmentType || 'consultation'
                  ] || 'Consultation'}
                </p>
                <p>
                  <strong>Mode:</strong>{' '}
                  {selectedAppointment.consultationMode === 'online'
                    ? 'Online Consultation'
                    : 'In-Person Clinic Visit'}
                </p>
                <p>
                  <strong>Clinic:</strong>{' '}
                  {selectedAppointment.doctorClinicName || 'Clinic'}{' '}
                  {selectedAppointment.doctorClinicAddress
                    ? `(${selectedAppointment.doctorClinicAddress})`
                    : ''}
                </p>
                {selectedAppointment.reason && (
                  <p>
                    <strong>Visit Reason:</strong> {selectedAppointment.reason}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedAppointment(null)}
                  className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAppointment(null);
                    onViewAppointments();
                  }}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Open Appointments
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Consultation Note Detail Modal ────────────────────────── */}
        {selectedConsultation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto">
              <div className="flex items-start justify-between border-b border-[var(--border-primary)] pb-3">
                <div>
                  <h3 className="text-base font-black text-[var(--text-primary)]">
                    Consultation Summary
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {selectedConsultation.doctorName} •{' '}
                    {formatDate(selectedConsultation.consultationDate)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedConsultation(null)}
                  className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)]">
                  <p className="font-bold text-[var(--text-primary)] mb-1">
                    Summary
                  </p>
                  <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                    {selectedConsultation.summary}
                  </p>
                </div>
                {selectedConsultation.chiefComplaints && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Chief Complaints
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.chiefComplaints}
                    </p>
                  </div>
                )}
                {selectedConsultation.symptomsOrConcerns && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Symptoms / Concerns
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.symptomsOrConcerns}
                    </p>
                  </div>
                )}
                {selectedConsultation.clinicalObservations && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Doctor Observations
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.clinicalObservations}
                    </p>
                  </div>
                )}
                {selectedConsultation.examinationFindings && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Examination Findings
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.examinationFindings}
                    </p>
                  </div>
                )}
                {selectedConsultation.assessment && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Clinical Assessment
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.assessment}
                    </p>
                  </div>
                )}
                {selectedConsultation.diagnosis && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Diagnosis
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.diagnosis}
                    </p>
                  </div>
                )}
                {selectedConsultation.treatmentPlan && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Treatment Plan
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.treatmentPlan}
                    </p>
                  </div>
                )}
                {selectedConsultation.recommendations && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Recommendations
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.recommendations}
                    </p>
                  </div>
                )}
                {selectedConsultation.patientInstructions && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
                    <p className="font-bold text-emerald-800 dark:text-emerald-200 mb-1">
                      Patient Instructions
                    </p>
                    <p className="text-[var(--text-primary)] whitespace-pre-wrap">
                      {selectedConsultation.patientInstructions}
                    </p>
                  </div>
                )}
                {selectedConsultation.additionalInstructions && (
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      Additional Instructions
                    </p>
                    <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                      {selectedConsultation.additionalInstructions}
                    </p>
                  </div>
                )}
                {(selectedConsultation.followUpRecommended ||
                  selectedConsultation.additionalTestsRequired) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedConsultation.followUpRecommended && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20">
                          Follow-up Recommended
                          {selectedConsultation.followUpTimeframe
                            ? `: ${selectedConsultation.followUpTimeframe}`
                            : ''}
                        </span>
                      )}
                      {selectedConsultation.additionalTestsRequired && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                          Additional Tests Recommended
                        </span>
                      )}
                    </div>
                  )}
                {selectedConsultation.sharedAt && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Shared on {formatDate(selectedConsultation.sharedAt)}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Prescription Detail Modal ─────────────────────────────── */}
        {selectedPrescription && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto">
              <div className="flex items-start justify-between border-b border-[var(--border-primary)] pb-3">
                <div>
                  <h3 className="text-base font-black text-[var(--text-primary)]">
                    Prescription Details
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {selectedPrescription.doctorName} •{' '}
                    {formatDate(selectedPrescription.prescriptionDate)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPrescription(null)}
                  className="w-8 h-8 rounded-full bg-[var(--bg-muted)] text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2.5">
                {selectedPrescription.medications.map((med, i) => (
                  <div
                    key={`detail-med-${i}`}
                    className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs space-y-1"
                  >
                    <p className="font-black text-[var(--text-primary)]">
                      {med.medicationName} ({med.dosage})
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      Frequency: {med.frequency} • Duration: {med.duration}
                    </p>
                    {med.instructions && (
                      <p className="text-[var(--text-muted)]">
                        Instructions: {med.instructions}
                      </p>
                    )}
                  </div>
                ))}
                {selectedPrescription.generalInstructions && (
                  <div className="p-3.5 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800 text-xs">
                    <strong>General Instructions:</strong>{' '}
                    {selectedPrescription.generalInstructions}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPrescription;
                    setSelectedPrescription(null);
                    setPreviewDocRx(target);
                  }}
                  className="flex-1 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                >
                  {selectedPrescription.document
                    ? 'View Attached Document'
                    : 'View Prescription Sheet'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleDownloadRxDocument(selectedPrescription)
                  }
                  className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Prescription Document Preview Modal ───────────────────── */}
        {previewDocRx && (
          <PrescriptionDocumentPreviewModal
            prescription={previewDocRx}
            actor="patient"
            onClose={() => setPreviewDocRx(null)}
            onDownload={handleDownloadRxDocument}
          />
        )}
      </div>
    );
  };

function scheduleCareFollowUpSuccess(actionResult: { meta?: { requestStatus?: string } }): boolean {
  return actionResult.meta?.requestStatus === 'fulfilled';
}
