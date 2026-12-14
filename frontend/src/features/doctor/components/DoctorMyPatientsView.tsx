import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { doctorApi } from '../api/doctor.api';
import type {
  DoctorPatientLatestReportStatus,
  DoctorPatientSummary,
  DoctorPatientTrimesterFilter,
  PaginatedDoctorPatientsResponse,
} from '../types/doctor.types';

interface DoctorMyPatientsViewProps {
  externalSearchQuery?: string;
  onNavigateTab?: (tab: 'primary_requests' | 'appointments' | 'care' | 'tests') => void;
}

const formatShortDate = (iso?: string | null): string => {
  if (!iso) return 'Not available';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getReportStatusConfig = (
  status: DoctorPatientLatestReportStatus
): { label: string; className: string } => {
  switch (status) {
    case 'results_available':
      return {
        label: 'Results Available',
        className:
          'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
      };
    case 'pending_review':
      return {
        label: 'Pending Review',
        className:
          'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
      };
    case 'uploaded':
      return {
        label: 'Record Uploaded',
        className:
          'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
      };
    case 'consent_required':
      return {
        label: 'Consent Restricted',
        className:
          'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
      };
    case 'none':
    default:
      return {
        label: 'No Reports Yet',
        className:
          'bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-primary)]',
      };
  }
};

const getInitials = (name?: string): string => {
  if (!name) return 'P';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

export const DoctorMyPatientsView: React.FC<DoctorMyPatientsViewProps> = ({
  externalSearchQuery = '',
  onNavigateTab,
}) => {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState(externalSearchQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(externalSearchQuery);
  const [trimester, setTrimester] = useState<DoctorPatientTrimesterFilter>('all');
  const [page, setPage] = useState(1);
  const limit = 9;

  const [data, setData] = useState<PaginatedDoctorPatientsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(externalSearchQuery);
  }, [externalSearchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await doctorApi.getMyPrimaryPatients({
        page,
        limit,
        search: debouncedSearch,
        trimester,
      });
      setData(res.data);
    } catch (err: unknown) {
      const message =
        (err as { userFriendlyMessage?: string; message?: string })
          ?.userFriendlyMessage ||
        (err as { message?: string })?.message ||
        'Unable to load your primary care patients right now.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, trimester]);

  useEffect(() => {
    void fetchPatients();
  }, [fetchPatients]);

  const handleTrimesterChange = (nextTrimester: DoctorPatientTrimesterFilter) => {
    setTrimester(nextTrimester);
    setPage(1);
  };

  const openPatientDashboard = (patient: DoctorPatientSummary) => {
    navigate(`/doctor/patients/${patient.patientId}`);
  };

  const counts = data?.trimesterCounts ?? {
    all: 0,
    trimester1: 0,
    trimester2: 0,
    trimester3: 0,
  };

  const items = data?.items ?? [];
  const pagination = data?.pagination;

  const trimesterTabs: Array<{
    key: DoctorPatientTrimesterFilter;
    label: string;
    count?: number;
  }> = [
    { key: 'all', label: 'All Patients', count: counts.all },
    { key: '1', label: '1st Trimester', count: counts.trimester1 },
    { key: '2', label: '2nd Trimester', count: counts.trimester2 },
    { key: '3', label: '3rd Trimester', count: counts.trimester3 },
    { key: 'unknown', label: 'Not Disclosed' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Active Primary Panel
            </span>
            {pagination && (
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                {counts.all} total active {counts.all === 1 ? 'patient' : 'patients'}
              </span>
            )}
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
            My Patients
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Patients with an active primary doctor relationship with you. Select any patient to open their centralized care dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('primary_requests')}
              className="px-4 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer"
            >
              Review Connection Requests
            </button>
          )}
          <button
            type="button"
            onClick={() => void fetchPatients()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-xs cursor-pointer"
          >
            Refresh List
          </button>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Trimester filter pills */}
          <div className="flex flex-wrap items-center gap-2">
            {trimesterTabs.map((tab) => {
              const active = trimester === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleTrimesterChange(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        active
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

          {/* Search box */}
          <div className="relative w-full md:w-72">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, email or phone..."
              aria-label="Search my patients"
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-emerald-500/40 transition"
            />
            <svg
              className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-2 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[var(--bg-muted)]" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-36 rounded bg-[var(--bg-muted)]" />
                  <div className="h-3 w-24 rounded bg-[var(--bg-muted)]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="h-12 rounded-xl bg-[var(--bg-muted)]" />
                <div className="h-12 rounded-xl bg-[var(--bg-muted)]" />
              </div>
              <div className="h-10 rounded-xl bg-[var(--bg-muted)]" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
          <button
            type="button"
            onClick={() => void fetchPatients()}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && items.length === 0 && (
        <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-12 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {debouncedSearch || trimester !== 'all'
              ? 'No matching patients found'
              : 'No active primary care patients yet'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            {debouncedSearch || trimester !== 'all'
              ? 'Try clearing your search filter or switching trimester tabs to see other active patients.'
              : 'Once a patient requests you as their primary doctor and you accept the request, their longitudinal pregnancy dashboard will appear here — even before their first appointment.'}
          </p>
          {(debouncedSearch || trimester !== 'all') ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setTrimester('all');
                setPage(1);
              }}
              className="mt-2 px-4 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition cursor-pointer"
            >
              Reset Filters
            </button>
          ) : onNavigateTab ? (
            <button
              type="button"
              onClick={() => onNavigateTab('primary_requests')}
              className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              Go to Primary Doctor Requests
            </button>
          ) : null}
        </div>
      )}

      {/* Patient Cards Grid */}
      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((patient) => {
            const reportStatus = getReportStatusConfig(patient.latestReportStatus);
            const displayName = patient.fullName || patient.name;

            return (
              <article
                key={patient.patientId}
                onClick={() => openPatientDashboard(patient)}
                className="group bg-[var(--bg-card)] border border-[var(--border-primary)] hover:border-emerald-500/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:shadow-md cursor-pointer"
              >
                {/* Top Header */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {patient.profileImage ? (
                        <img
                          src={patient.profileImage}
                          alt={displayName}
                          className="w-12 h-12 rounded-2xl object-cover border border-[var(--border-primary)] shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                          {getInitials(displayName)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[var(--text-primary)] group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition truncate">
                          {displayName}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {patient.email || patient.phone || 'Active Primary Patient'}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Active
                    </span>
                  </div>

                  {/* Pregnancy Stage Highlight */}
                  <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] p-3.5 space-y-2.5">
                    {!patient.sharePregnancyDetails ? (
                      <p className="text-xs font-medium text-[var(--text-muted)]">
                        Pregnancy timeline sharing disabled by patient
                      </p>
                    ) : patient.pregnancyWeek !== undefined ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-[var(--text-primary)]">
                            Week {patient.pregnancyWeek}
                            {patient.pregnancyDay !== undefined
                              ? ` + ${patient.pregnancyDay}d`
                              : ''}
                          </span>
                          {patient.trimester ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-300 border border-rose-500/20">
                              Trimester {patient.trimester}
                            </span>
                          ) : null}
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border-primary)]/60 text-[11px]">
                          <div>
                            <span className="block text-[var(--text-muted)]">LMP</span>
                            <span className="font-semibold text-[var(--text-primary)]">
                              {formatShortDate(patient.lmpDate)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[var(--text-muted)]">EDD</span>
                            <span className="font-semibold text-[var(--text-primary)]">
                              {formatShortDate(patient.edd)}
                            </span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs font-medium text-[var(--text-muted)]">
                        Gestational age not configured yet (no LMP/EDD)
                      </p>
                    )}
                  </div>

                  {/* Key Clinical Metrics */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] px-3 py-2.5">
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Last Consultation
                      </span>
                      <span className="mt-0.5 block font-semibold text-[var(--text-primary)] truncate">
                        {patient.lastConsultationDate
                          ? formatShortDate(patient.lastConsultationDate)
                          : 'None yet'}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)] px-3 py-2.5">
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Next Appointment
                      </span>
                      <span className="mt-0.5 block font-semibold text-[var(--text-primary)] truncate">
                        {patient.nextAppointment
                          ? `${formatShortDate(patient.nextAppointment.appointmentDate)} · ${patient.nextAppointment.timeSlot}`
                          : 'None scheduled'}
                      </span>
                    </div>
                  </div>

                  {/* Investigations & Latest Report */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        patient.pendingInvestigationsCount > 0
                          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                      }`}
                    >
                      {patient.pendingInvestigationsCount} pending{' '}
                      {patient.pendingInvestigationsCount === 1
                        ? 'investigation'
                        : 'investigations'}
                    </span>

                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${reportStatus.className}`}
                      title={patient.latestReportLabel || reportStatus.label}
                    >
                      {reportStatus.label}
                    </span>
                  </div>
                </div>

                {/* Footer CTA */}
                <div className="pt-3 border-t border-[var(--border-primary)]/70 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--text-muted)] truncate">
                    {patient.latestReportLabel
                      ? `Latest: ${patient.latestReportLabel}`
                      : patient.connectedAt
                        ? `Connected ${formatShortDate(patient.connectedAt)}`
                        : 'Open centralized patient chart'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:translate-x-0.5 transition-transform">
                    View Dashboard →
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl px-5 py-3.5">
          <p className="text-xs text-[var(--text-secondary)]">
            Showing page <span className="font-bold">{pagination.page}</span> of{' '}
            <span className="font-bold">{pagination.totalPages}</span> ({pagination.total}{' '}
            matching patients)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-muted)] transition cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-muted)] transition cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
