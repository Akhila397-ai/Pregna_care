import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doctorApi } from '../api/doctor.api';
import type { PrimaryDoctorRelationship } from '../types/doctor.types';

interface DoctorPrimaryRequestsViewProps {
  onRequestsChanged: () => void;
  onManagePatientCare?: (patientId: string) => void;
  onManagePatientTests?: (patientId: string) => void;
}

type RequestBucket = 'pending' | 'active' | 'declined' | 'all';

const formatDate = (val?: string) => {
  if (!val) return '—';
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

export const DoctorPrimaryRequestsView: React.FC<
  DoctorPrimaryRequestsViewProps
> = ({ onRequestsChanged, onManagePatientCare, onManagePatientTests }) => {
  const navigate = useNavigate();
  const [bucket, setBucket] = useState<RequestBucket>('pending');
  const [items, setItems] = useState<PrimaryDoctorRelationship[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [decliningItem, setDecliningItem] =
    useState<PrimaryDoctorRelationship | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await doctorApi.getDoctorPrimaryRequests(bucket);
      setItems(res.data || []);
    } catch (err: unknown) {
      const axiosErr = err as {
        userFriendlyMessage?: string;
        response?: { data?: { error?: string; message?: string } };
      };
      setError(
        axiosErr?.response?.data?.error ||
          axiosErr?.response?.data?.message ||
          axiosErr?.userFriendlyMessage ||
          'Unable to load primary doctor requests.'
      );
    } finally {
      setLoading(false);
    }
  }, [bucket]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleAccept = async (req: PrimaryDoctorRelationship) => {
    setBusyId(req.id);
    setError(null);
    try {
      const res = await doctorApi.respondToPrimaryRequest(req.id, {
        action: 'accept',
      });
      if (res.success) {
        setFeedback(`Accepted ${req.patientName || 'patient'} as your primary care patient.`);
        setTimeout(() => setFeedback(null), 5000);
        await loadRequests();
        onRequestsChanged();
      }
    } catch (err: unknown) {
      const axiosErr = err as {
        userFriendlyMessage?: string;
        response?: { data?: { error?: string; message?: string } };
      };
      setError(
        axiosErr?.response?.data?.error ||
          axiosErr?.response?.data?.message ||
          axiosErr?.userFriendlyMessage ||
          'Unable to accept primary doctor request.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineSubmit = async () => {
    if (!decliningItem) return;
    setBusyId(decliningItem.id);
    setError(null);
    try {
      const res = await doctorApi.respondToPrimaryRequest(decliningItem.id, {
        action: 'decline',
        reason: declineReason.trim() || undefined,
      });
      if (res.success) {
        setDecliningItem(null);
        setDeclineReason('');
        setFeedback('Primary doctor request declined.');
        setTimeout(() => setFeedback(null), 5000);
        await loadRequests();
        onRequestsChanged();
      }
    } catch (err: unknown) {
      const axiosErr = err as {
        userFriendlyMessage?: string;
        response?: { data?: { error?: string; message?: string } };
      };
      setError(
        axiosErr?.response?.data?.error ||
          axiosErr?.response?.data?.message ||
          axiosErr?.userFriendlyMessage ||
          'Unable to decline request.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)]">
            Primary Doctor Requests
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Review incoming patient requests, pregnancy details shared with consent, and manage connected primary patients.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRequests()}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-secondary)] cursor-pointer self-start sm:self-auto"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
          ⚠️ {error}
        </div>
      )}

      {/* Bucket Filter Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-primary)]">
        {(
          [
            { id: 'pending', label: 'Incoming Requests (Pending)' },
            { id: 'active', label: 'Connected Primary Patients' },
            { id: 'declined', label: 'Declined Requests' },
            { id: 'all', label: 'All History' },
          ] as Array<{ id: RequestBucket; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setBucket(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              bucket === tab.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-44 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)]"
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && items.length === 0 && (
        <div className="p-10 rounded-3xl bg-[var(--bg-card)] border border-dashed border-[var(--border-primary)] text-center space-y-2">
          <p className="text-sm font-black text-[var(--text-primary)]">
            {bucket === 'pending'
              ? 'No pending primary doctor requests'
              : bucket === 'active'
                ? 'No connected primary patients yet'
                : 'No records in this view'}
          </p>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            {bucket === 'pending'
              ? 'When patients request you as their primary care physician, their authorized request details will appear here.'
              : 'Accepted patients and past request outcomes appear here for quick reference.'}
          </p>
        </div>
      )}

      {/* Cards Grid */}
      {!loading && items.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map((req) => (
            <div
              key={req.id}
              className="p-5 rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-black text-base flex items-center justify-center shrink-0">
                      {(req.patientName || 'P').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-[var(--text-primary)] truncate">
                        {req.patientName || 'Patient'}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {req.patientEmail || 'Email private'}
                        {req.status === 'active' && req.patientPhone
                          ? ` • ${req.patientPhone}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full shrink-0 border ${
                      req.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                        : req.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                          : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                {/* Authorized Pregnancy Context */}
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] text-xs space-y-1.5">
                  {req.sharePregnancyDetails === false ? (
                    <p className="text-[var(--text-muted)] italic">
                      Patient chose to keep pregnancy dates private until further sharing.
                    </p>
                  ) : req.patientPregnancyWeek !== undefined ? (
                    <>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--text-muted)]">Gestational Age:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          Week {req.patientPregnancyWeek}
                          {req.patientPregnancyDay !== undefined
                            ? ` + ${req.patientPregnancyDay}d`
                            : ''}
                          {req.patientTrimester
                            ? ` (Trimester ${req.patientTrimester})`
                            : ''}
                        </span>
                      </div>
                      {req.patientEdd && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--text-muted)]">Estimated Due Date (EDD):</span>
                          <span className="font-bold text-[var(--text-primary)]">
                            {formatDate(req.patientEdd)}
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--text-muted)]">Journey Stage:</span>
                      <span className="font-bold text-[var(--text-primary)] capitalize">
                        {req.patientOnboardingType || 'General Maternal Care'}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between gap-2 pt-1 border-t border-[var(--border-primary)]/60">
                    <span className="text-[var(--text-muted)]">Medical Records Consent:</span>
                    <span
                      className={`font-bold ${
                        req.shareMedicalRecordsConsent
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {req.shareMedicalRecordsConsent
                        ? 'Consented on Acceptance'
                        : 'Private (Not Shared)'}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-[var(--text-muted)] flex flex-wrap gap-3">
                  <span>Requested: {formatDate(req.requestedAt)}</span>
                  {req.respondedAt && <span>Responded: {formatDate(req.respondedAt)}</span>}
                  {req.endedAt && <span>Ended: {formatDate(req.endedAt)}</span>}
                </div>

                {req.rejectionReason && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    <strong>Decline Reason:</strong> {req.rejectionReason}
                  </div>
                )}
              </div>

              {/* Actions */}
              {req.status === 'pending' && (
                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-primary)]">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleAccept(req)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {busyId === req.id ? 'Processing...' : '✓ Accept Request'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => {
                      setDeclineReason('');
                      setDecliningItem(req);
                    }}
                    className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 text-xs font-bold text-[var(--text-secondary)] cursor-pointer disabled:opacity-50"
                  >
                    ✕ Decline
                  </button>
                </div>
              )}

              {req.status === 'active' && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-primary)]">
                  <button
                    type="button"
                    onClick={() => navigate(`/doctor/patients/${req.patientId}`)}
                    className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Open Patient Dashboard →
                  </button>
                  {onManagePatientCare && (
                    <button
                      type="button"
                      onClick={() => onManagePatientCare(req.patientId)}
                      className="flex-1 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/30 text-xs font-bold text-violet-700 dark:text-violet-300 cursor-pointer"
                    >
                      Care Notes &amp; Rx
                    </button>
                  )}
                  {onManagePatientTests && (
                    <button
                      type="button"
                      onClick={() => onManagePatientTests(req.patientId)}
                      className="flex-1 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                    >
                      Tests &amp; Scans
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Decline Reason Modal */}
      {decliningItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Decline Primary Doctor Request?
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Optionally provide a helpful reason for{' '}
              <strong>{decliningItem.patientName || 'this patient'}</strong>:
            </p>
            <textarea
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="e.g., Currently at full primary care capacity..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDecliningItem(null)}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === decliningItem.id}
                onClick={() => void handleDeclineSubmit()}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {busyId === decliningItem.id ? 'Declining...' : 'Confirm Decline'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
