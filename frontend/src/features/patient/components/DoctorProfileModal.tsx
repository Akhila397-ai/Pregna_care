import React, { useState } from 'react';
import { VerifiedDoctor } from '@/features/doctor/types/doctor.types';
import { doctorApi } from '@/features/doctor/api/doctor.api';

interface DoctorProfileModalProps {
  doctor: VerifiedDoctor;
  isCurrentPrimary?: boolean;
  isPendingPrimary?: boolean;
  hasOtherActivePrimary?: boolean;
  otherActiveDoctorName?: string;
  hasOtherPendingPrimary?: boolean;
  otherPendingDoctorName?: string;
  onClose: () => void;
  onBookAppointment: (doctor: VerifiedDoctor) => void;
  onPrimaryDoctorRequested: (message?: string) => void;
}

const getApiErrorMessage = (err: unknown, fallback: string): string => {
  const axiosErr = err as {
    userFriendlyMessage?: string;
    response?: { data?: { error?: string; message?: string } };
  };
  return (
    axiosErr?.response?.data?.error ||
    axiosErr?.response?.data?.message ||
    axiosErr?.userFriendlyMessage ||
    fallback
  );
};

export const DoctorProfileModal: React.FC<DoctorProfileModalProps> = ({
  doctor,
  isCurrentPrimary,
  isPendingPrimary,
  hasOtherActivePrimary,
  otherActiveDoctorName,
  hasOtherPendingPrimary,
  otherPendingDoctorName,
  onClose,
  onBookAppointment,
  onPrimaryDoctorRequested,
}) => {
  const [showConfirmPrimary, setShowConfirmPrimary] = useState<boolean>(false);
  const [sharePregnancyDetails, setSharePregnancyDetails] = useState<boolean>(true);
  const [shareMedicalRecordsConsent, setShareMedicalRecordsConsent] = useState<boolean>(false);
  const [loadingPrimary, setLoadingPrimary] = useState<boolean>(false);
  const [errorPrimary, setErrorPrimary] = useState<string | null>(null);

  const handleRequestPrimary = async (transitionFirst = false) => {
    setLoadingPrimary(true);
    setErrorPrimary(null);
    try {
      if (transitionFirst) {
        if (hasOtherPendingPrimary) {
          await doctorApi.cancelPrimaryDoctorRequest();
        }
        if (hasOtherActivePrimary) {
          await doctorApi.removePrimaryDoctor();
        }
      }

      const response = await doctorApi.requestPrimaryDoctor(
        doctor.userId || doctor.id,
        {
          sharePregnancyDetails,
          shareMedicalRecordsConsent,
        }
      );

      if (response.success) {
        onPrimaryDoctorRequested(
          `Primary doctor request sent to ${doctor.fullName || doctor.name}.`
        );
        setShowConfirmPrimary(false);
      } else {
        setErrorPrimary(response.message || 'Unable to request primary doctor.');
      }
    } catch (err: unknown) {
      setErrorPrimary(
        getApiErrorMessage(
          err,
          'Unable to send primary doctor request. Please try again.'
        )
      );
    } finally {
      setLoadingPrimary(false);
    }
  };

  const handleCancelOwnPending = async () => {
    setLoadingPrimary(true);
    setErrorPrimary(null);
    try {
      await doctorApi.cancelPrimaryDoctorRequest();
      onPrimaryDoctorRequested('Pending primary doctor request cancelled.');
    } catch (err: unknown) {
      setErrorPrimary(
        getApiErrorMessage(err, 'Unable to cancel pending request.')
      );
    } finally {
      setLoadingPrimary(false);
    }
  };

  const formatAvailability = (availability?: VerifiedDoctor['availability']) => {
    if (!availability || !availability.days || availability.days.length === 0) {
      return 'Available by scheduled appointment';
    }
    const daysStr = availability.days.join(', ');
    const timeStr =
      availability.startTime && availability.endTime
        ? ` (${availability.startTime} – ${availability.endTime})`
        : '';
    return `${daysStr}${timeStr}`;
  };

  const needsTransition = Boolean(hasOtherActivePrimary || hasOtherPendingPrimary);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header with Close */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-4">
            {doctor.profileImage ? (
              <img
                src={doctor.profileImage}
                alt={doctor.fullName || doctor.name}
                className="w-16 h-16 rounded-2xl object-cover border border-[var(--border-primary)] shadow-xs"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-black text-2xl flex items-center justify-center border border-[var(--border-primary)]">
                {(doctor.fullName || doctor.name || 'D').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black text-[var(--text-primary)]">
                  {doctor.fullName || doctor.name}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold border border-emerald-300 dark:border-emerald-800">
                  ✓ Verified
                </span>
              </div>
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {doctor.specialization}
              </p>
              {doctor.qualification && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  {doctor.qualification}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close doctor profile"
            className="w-8 h-8 rounded-full bg-[var(--bg-muted)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] flex items-center justify-center text-sm font-bold transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Status Banners */}
        {isCurrentPrimary && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-medium">
            <span>★</span>
            <span>This physician is your active <strong>Primary Doctor</strong> on PregnaCare.</span>
          </div>
        )}

        {isPendingPrimary && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <span>⏳</span>
              <span>Primary Doctor Request Pending</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Your connection request is awaiting this doctor&apos;s confirmation.
            </p>
            <button
              type="button"
              onClick={handleCancelOwnPending}
              disabled={loadingPrimary}
              className="px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-[var(--bg-card)] text-xs font-bold text-amber-800 dark:text-amber-200 cursor-pointer disabled:opacity-50"
            >
              {loadingPrimary ? 'Cancelling...' : 'Cancel Pending Request'}
            </button>
          </div>
        )}

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
            <span className="text-[10px] uppercase font-extrabold text-[var(--text-muted)] tracking-wider">
              Experience
            </span>
            <p className="font-bold text-[var(--text-primary)]">
              {doctor.experience} {doctor.experience === 1 ? 'Year' : 'Years'}
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
            <span className="text-[10px] uppercase font-extrabold text-[var(--text-muted)] tracking-wider">
              Consultation Fee
            </span>
            <p className="font-bold text-emerald-600 dark:text-emerald-400">
              {typeof doctor.consultationFee === 'number' && doctor.consultationFee > 0
                ? `$${doctor.consultationFee}`
                : 'Available on booking'}
            </p>
          </div>

          <div className="col-span-2 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
            <span className="text-[10px] uppercase font-extrabold text-[var(--text-muted)] tracking-wider">
              Clinic &amp; Hospital
            </span>
            <p className="font-bold text-[var(--text-primary)]">
              {doctor.clinicName || 'Clinic'}
            </p>
            {doctor.clinicAddress && (
              <p className="text-[11px] text-[var(--text-secondary)]">
                📍 {doctor.clinicAddress}
              </p>
            )}
          </div>

          <div className="col-span-2 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
            <span className="text-[10px] uppercase font-extrabold text-[var(--text-muted)] tracking-wider">
              Working Availability
            </span>
            <p className="text-[11px] text-[var(--text-secondary)]">
              🕒 {formatAvailability(doctor.availability)}
            </p>
          </div>
        </div>

        {errorPrimary && !showConfirmPrimary && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
            ⚠️ {errorPrimary}
          </div>
        )}

        {/* Request Confirmation Flow */}
        {showConfirmPrimary ? (
          <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border-2 border-emerald-200 dark:border-emerald-900/60 space-y-3 animate-in fade-in duration-150">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-bold text-xs">
              <span>👩‍⚕️</span>
              <span>
                {needsTransition
                  ? 'Confirm Primary Doctor Transition'
                  : 'Confirm Primary Doctor Request'}
              </span>
            </div>

            {hasOtherActivePrimary && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
                You currently have an active primary doctor (
                <strong>{otherActiveDoctorName || 'Current Doctor'}</strong>). Switching will end that active relationship before sending this request so you never have overlapping primary doctors.
              </div>
            )}

            {hasOtherPendingPrimary && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
                You have a pending request with{' '}
                <strong>{otherPendingDoctorName || 'another doctor'}</strong>. Sending this request will cancel the previous pending request first.
              </div>
            )}

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Send a connection request to <strong>{doctor.fullName || doctor.name}</strong>. Your primary doctor relationship becomes active once they accept.
            </p>

            {/* Privacy & Consent Toggles */}
            <div className="space-y-2 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)] text-[11px]">
              <label className="flex items-start gap-2 cursor-pointer text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={sharePregnancyDetails}
                  onChange={(e) => setSharePregnancyDetails(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Share pregnancy stage (gestational age, trimester &amp; EDD) to help the doctor review my request.
                </span>
              </label>

              <label className="flex items-start gap-2 cursor-pointer text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={shareMedicalRecordsConsent}
                  onChange={(e) => setShareMedicalRecordsConsent(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Consent to share my uploaded medical records once the doctor accepts (you can change this any time).
                </span>
              </label>
            </div>

            {errorPrimary && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                ⚠️ {errorPrimary}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setErrorPrimary(null);
                  setShowConfirmPrimary(false);
                }}
                disabled={loadingPrimary}
                className="flex-1 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => void handleRequestPrimary(needsTransition)}
                disabled={loadingPrimary}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                {loadingPrimary
                  ? 'Sending Request...'
                  : needsTransition
                    ? 'Switch & Send Request'
                    : 'Confirm Request'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={() => onBookAppointment(doctor)}
              className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <span>📅</span>
              <span>Book Appointment</span>
            </button>

            {!isCurrentPrimary && !isPendingPrimary && (
              <button
                type="button"
                onClick={() => {
                  setErrorPrimary(null);
                  setShowConfirmPrimary(true);
                }}
                className="w-full py-3 px-4 rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-100/70 text-emerald-800 dark:text-emerald-200 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-2"
              >
                <span>👩‍⚕️</span>
                <span>
                  {needsTransition
                    ? 'Switch & Request as Primary Doctor'
                    : 'Request as Primary Doctor'}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
