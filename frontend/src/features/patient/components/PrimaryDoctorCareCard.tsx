import React, { useState } from 'react';
import { notify } from '@/shared/utils/notify';
import {
  PatientPrimaryDoctorStatus,
  VerifiedDoctor,
} from '@/features/doctor/types/doctor.types';
import { doctorApi } from '@/features/doctor/api/doctor.api';

interface PrimaryDoctorCareCardProps {
  status: PatientPrimaryDoctorStatus | null;
  loading: boolean;
  onRefresh: () => void;
  onFindDoctor: () => void;
  onBookAppointment: (doctor: VerifiedDoctor) => void;
  onViewDoctorProfile: (doctor: VerifiedDoctor) => void;
}

const formatDateShort = (val?: string) => {
  if (!val) return '';
  try {
    return new Date(val).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return val;
  }
};

export const PrimaryDoctorCareCard: React.FC<PrimaryDoctorCareCardProps> = ({
  status,
  loading,
  onRefresh,
  onFindDoctor,
  onBookAppointment,
  onViewDoctorProfile,
}) => {
  const [canceling, setCanceling] = useState<boolean>(false);
  const [removing, setRemoving] = useState<boolean>(false);
  const [savingConsent, setSavingConsent] = useState<boolean>(false);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState<boolean>(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleCancelRequest = async () => {
    setCanceling(true);
    setActionError(null);
    try {
      await doctorApi.cancelPrimaryDoctorRequest();
      setShowCancelConfirm(false);
      notify.success('Primary doctor request cancelled.');
      onRefresh();
    } catch {
      setActionError('Unable to cancel pending request. Please try again.');
    } finally {
      setCanceling(false);
    }
  };

  const handleRemoveDoctor = async () => {
    setRemoving(true);
    setActionError(null);
    try {
      await doctorApi.removePrimaryDoctor();
      setShowRemoveConfirm(false);
      notify.success('Primary doctor relationship ended.');
      onRefresh();
    } catch {
      setActionError('Unable to end primary doctor relationship. Please try again.');
    } finally {
      setRemoving(false);
    }
  };

  const handleToggleConsent = async (
    field: 'sharePregnancyDetails' | 'shareMedicalRecordsConsent',
    nextValue: boolean
  ) => {
    setSavingConsent(true);
    setActionError(null);
    try {
      await doctorApi.updatePrimaryDoctorConsent({ [field]: nextValue });
      notify.success('Sharing permissions updated.');
      onRefresh();
    } catch {
      setActionError('Unable to update sharing permissions.');
    } finally {
      setSavingConsent(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] animate-pulse space-y-3">
        <div className="h-5 bg-[var(--bg-muted)] rounded-md w-1/3" />
        <div className="h-4 bg-[var(--bg-muted)] rounded-md w-2/3" />
      </div>
    );
  }

  // ── State 1: Active Primary Doctor ───────────────────────────
  if (status?.hasPrimaryDoctor && status.primaryDoctor) {
    const doc = status.primaryDoctor;
    const rel = status.relationship;
    return (
      <div className="p-6 rounded-3xl bg-linear-to-br from-emerald-500/10 via-[var(--bg-card)] to-teal-500/5 border-2 border-emerald-500/30 dark:border-emerald-500/20 shadow-sm relative overflow-hidden space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {doc.profileImage ? (
              <img
                src={doc.profileImage}
                alt={doc.fullName || doc.name}
                className="w-14 h-14 rounded-2xl object-cover border border-emerald-500/30 shadow-xs shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-black text-xl flex items-center justify-center border border-emerald-500/30 shadow-inner shrink-0">
                {(doc.fullName || doc.name || 'D').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  ★ Active Primary Doctor
                </span>
                {rel?.respondedAt && (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Connected {formatDateShort(rel.respondedAt)}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-black text-[var(--text-primary)]">
                {doc.fullName || doc.name}
              </h3>
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {doc.specialization}
                {doc.qualification ? ` • ${doc.qualification}` : ''}
                {doc.experience > 0 ? ` • ${doc.experience} yrs exp` : ''}
              </p>
              {doc.clinicName && (
                <p className="text-xs text-[var(--text-muted)]">
                  🏥 {doc.clinicName} {doc.clinicAddress ? `• ${doc.clinicAddress}` : ''}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:self-center">
            <button
              type="button"
              onClick={() => onBookAppointment(doc)}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <span>📅</span>
              <span>Book Consultation</span>
            </button>
            <button
              type="button"
              onClick={() => onViewDoctorProfile(doc)}
              className="px-3.5 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] font-bold text-xs transition cursor-pointer"
            >
              View Profile
            </button>
            <button
              type="button"
              onClick={() => setShowRemoveConfirm((v) => !v)}
              className="px-3 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
            >
              End Relationship
            </button>
          </div>
        </div>

        {/* Consent Settings Bar */}
        {rel && (
          <div className="p-3.5 rounded-2xl bg-[var(--bg-card)]/90 border border-[var(--border-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)] font-medium">
                <input
                  type="checkbox"
                  disabled={savingConsent}
                  checked={rel.sharePregnancyDetails !== false}
                  onChange={(e) =>
                    void handleToggleConsent('sharePregnancyDetails', e.target.checked)
                  }
                />
                <span>Share pregnancy summary (stage &amp; EDD)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)] font-medium">
                <input
                  type="checkbox"
                  disabled={savingConsent}
                  checked={rel.shareMedicalRecordsConsent === true}
                  onChange={(e) =>
                    void handleToggleConsent('shareMedicalRecordsConsent', e.target.checked)
                  }
                />
                <span>Allow access to uploaded medical records</span>
              </label>
            </div>

            {status.relationshipHistory && status.relationshipHistory.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer shrink-0"
              >
                {showHistory ? 'Hide History' : 'Connection History'}
              </button>
            )}
          </div>
        )}

        {actionError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
            ⚠️ {actionError}
          </p>
        )}

        {/* End Relationship Confirmation */}
        {showRemoveConfirm && (
          <div className="p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 space-y-2 animate-in fade-in duration-150">
            <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300">
              End primary doctor relationship with {doc.fullName || doc.name}?
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              After ending this relationship, you can choose another primary doctor whenever you wish without overlapping connections.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowRemoveConfirm(false)}
                disabled={removing}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
              >
                Keep Doctor
              </button>
              <button
                type="button"
                onClick={() => void handleRemoveDoctor()}
                disabled={removing}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {removing ? 'Ending...' : 'Yes, End Relationship'}
              </button>
            </div>
          </div>
        )}

        {showHistory && status.relationshipHistory && (
          <RelationshipHistoryList history={status.relationshipHistory} />
        )}
      </div>
    );
  }

  // ── State 2: Pending Request ─────────────────────────────────
  if (status?.hasPendingRequest && (status.pendingDoctor || status.pendingRequest?.doctor)) {
    const doc = (status.pendingDoctor || status.pendingRequest?.doctor)!;
    return (
      <div className="p-6 rounded-3xl bg-amber-500/10 dark:bg-amber-500/5 border-2 border-amber-500/30 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 flex items-center justify-center text-2xl shrink-0">
              ⏳
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                  Request Pending
                </span>
                {status.pendingRequest?.requestedAt && (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Sent {formatDateShort(status.pendingRequest.requestedAt)}
                  </span>
                )}
              </div>
              <h3 className="text-base font-black text-[var(--text-primary)]">
                {doc.fullName || doc.name}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                We sent your primary doctor request to {doc.fullName || doc.name} ({doc.specialization}). You will see their active care profile once they accept.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => onViewDoctorProfile(doc)}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              View Profile
            </button>
            <button
              type="button"
              onClick={() => setShowCancelConfirm((v) => !v)}
              disabled={canceling}
              className="px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-[var(--bg-card)] hover:bg-amber-50 text-amber-800 dark:text-amber-200 font-bold text-xs transition cursor-pointer disabled:opacity-50"
            >
              Cancel Request
            </button>
          </div>
        </div>

        {showCancelConfirm && (
          <div className="p-3.5 rounded-2xl bg-[var(--bg-card)] border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[var(--text-secondary)]">
              Cancel your pending primary doctor request to <strong>{doc.fullName || doc.name}</strong>?
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] font-bold cursor-pointer"
              >
                Keep Pending
              </button>
              <button
                type="button"
                onClick={() => void handleCancelRequest()}
                disabled={canceling}
                className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {canceling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
            ⚠️ {actionError}
          </p>
        )}
      </div>
    );
  }

  // ── State 3: No Active/Pending Primary Doctor (Show latest Declined/Cancelled/Ended status + CTA) ──
  const latest = status?.latestRelationship;
  return (
    <div className="space-y-3">
      {latest && latest.status === 'declined' && (
        <div className="p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300">
                Request Declined
              </span>
              {latest.respondedAt && (
                <span className="text-[11px] text-[var(--text-muted)]">
                  {formatDateShort(latest.respondedAt)}
                </span>
              )}
            </div>
            <p className="font-bold text-[var(--text-primary)]">
              {latest.doctorName || 'The doctor'} was unable to accept your primary doctor request.
            </p>
            {latest.rejectionReason && (
              <p className="text-[var(--text-secondary)]">
                Reason: {latest.rejectionReason}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onFindDoctor}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Choose Another Doctor
          </button>
        </div>
      )}

      {latest && (latest.status === 'cancelled' || latest.status === 'ended') && (
        <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>
            Previous request with <strong>{latest.doctorName || 'Doctor'}</strong> is{' '}
            <strong className="capitalize">{latest.status}</strong>
            {latest.endedAt ? ` (${formatDateShort(latest.endedAt)})` : ''}.
          </span>
          {status?.relationshipHistory && status.relationshipHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              {showHistory ? 'Hide History' : 'View History'}
            </button>
          )}
        </div>
      )}

      {showHistory && status?.relationshipHistory && (
        <RelationshipHistoryList history={status.relationshipHistory} />
      )}

      <div className="p-6 rounded-3xl bg-linear-to-r from-emerald-500/5 via-[var(--bg-card)] to-purple-500/5 border border-[var(--border-primary)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="text-xl">👩‍⚕️</span>
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Choose Your Primary Doctor
            </h3>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Select a verified healthcare professional to coordinate your prenatal care. You can still book appointments with other specialists at any time.
          </p>
        </div>

        <button
          type="button"
          onClick={onFindDoctor}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer shrink-0 self-start sm:self-auto flex items-center gap-1.5"
        >
          <span>🔎</span>
          <span>Find &amp; Choose Doctor</span>
        </button>
      </div>
    </div>
  );
};

const RelationshipHistoryList: React.FC<{
  history: NonNullable<PatientPrimaryDoctorStatus['relationshipHistory']>;
}> = ({ history }) => (
  <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-2 text-xs">
    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
      Primary Doctor Relationship History
    </p>
    <div className="space-y-1.5">
      {history.slice(0, 5).map((item) => (
        <div
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-primary)]"
        >
          <div>
            <span className="font-bold text-[var(--text-primary)]">
              {item.doctorName || 'Doctor'}
            </span>
            {item.doctorSpecialization && (
              <span className="text-[var(--text-muted)]">
                {' '}• {item.doctorSpecialization}
              </span>
            )}
            {item.rejectionReason && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                Note: {item.rejectionReason}
              </p>
            )}
          </div>
          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[var(--bg-muted)] text-[var(--text-secondary)]">
            {item.status}
          </span>
        </div>
      ))}
    </div>
  </div>
);
