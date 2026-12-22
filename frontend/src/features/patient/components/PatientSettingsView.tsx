import React, { useState } from 'react';
import { useAppDispatch } from '@/app/store/hooks';
import { getAuthErrorMessage, updateProfileThunk } from '@/app/store/slices/auth.slice';
import { authApi } from '@/features/auth/api/auth.api';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { OnboardingType } from '@/features/auth/types/auth.types';
import { ScheduleNotificationToggle } from '@/features/schedule/components/ScheduleNotificationToggle';

interface PatientSettingsViewProps {
  onOpenSwitchModal: () => void;
  onOpenSOSModal: () => void;
  onOpenLmpModal?: () => void;
  onOpenDoctors?: () => void;
  onOpenCare?: () => void;
}

const getJourneyLabel = (type: OnboardingType): string => {
  if (type === 'trying') return 'Planning for a Baby';
  if (type === 'pregnant') return 'Tracking My Pregnancy';
  return 'Exploring & Learning';
};

export const PatientSettingsView: React.FC<PatientSettingsViewProps> = ({
  onOpenSwitchModal,
  onOpenSOSModal,
  onOpenLmpModal,
  onOpenDoctors,
  onOpenCare,
}) => {
  const dispatch = useAppDispatch();
  const { user, logoutUser } = useAuth();

  // ── Profile Form State ──────────────────────────────────────
  const [name, setName] = useState<string>(user?.name ?? '');
  const [phone, setPhone] = useState<string>(user?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // ── Password Form State ─────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setProfileError('Full name must contain at least 2 characters.');
      return;
    }

    if (
      trimmedPhone.length > 0 &&
      (trimmedPhone.length < 6 || !/^[0-9+\s()-]+$/.test(trimmedPhone))
    ) {
      setProfileError('Please enter a valid phone number (at least 6 digits).');
      return;
    }

    try {
      setSavingProfile(true);
      const result = await dispatch(
        updateProfileThunk({ name: trimmedName, phone: trimmedPhone })
      );

      if (updateProfileThunk.fulfilled.match(result)) {
        setName(result.payload.user.name);
        setPhone(result.payload.user.phone ?? '');
        setProfileSuccess(result.payload.message || 'Profile updated successfully.');
      } else {
        setProfileError(
          typeof result.payload === 'string'
            ? result.payload
            : 'Unable to update your profile.'
        );
      }
    } catch (err: unknown) {
      setProfileError(getAuthErrorMessage(err, 'Unable to update your profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must contain at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    try {
      setSavingPassword(true);
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(res.message || 'Password updated successfully.');
    } catch (err: unknown) {
      setPasswordError(getAuthErrorMessage(err, 'Unable to update your password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
          Account &amp; Settings
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
          Update your personal details, manage password security, and configure push notifications.
        </p>
      </div>

      {/* ── Account Summary & Profile Form ───────────────────────── */}
      <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-7 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-primary)]">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-black text-xl flex items-center justify-center border border-[var(--border-primary)]">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {user?.name || 'PregnaCare Member'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{user?.email || ''}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  Verified Account
                </span>
                <span className="inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-primary)]">
                  {getJourneyLabel(user?.onboardingType || null)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logoutUser}
            className="px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition cursor-pointer self-start sm:self-auto"
          >
            Log Out
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Personal Information
            </h3>
          </div>

          {profileError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              {profileError}
            </div>
          )}

          {profileSuccess && (
            <div
              role="status"
              className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              {profileSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Full Name <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                maxLength={100}
                placeholder="Your full name"
                className="w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Phone Number
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={25}
                placeholder="+91 98765 43210"
                className="w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Email Address
            </span>
            <input
              type="email"
              value={user?.email ?? ''}
              disabled
              className="w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)]/70 px-4 py-2.5 text-sm text-[var(--text-muted)] cursor-not-allowed"
            />
          </label>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </section>

      {/* ── Password & Security ───────────────────────────────────── */}
      <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Password &amp; Security
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Update your account password to keep your health records protected.
          </p>
        </div>

        {user?.isGoogleAccount && (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            This account is linked with Google Sign-In. If you have not created a local password yet, log out and use <strong>Forgot Password</strong> to set one first.
          </div>
        )}

        {passwordError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
          >
            {passwordError}
          </div>
        )}

        {passwordSuccess && (
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            {passwordSuccess}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Current Password
              </span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter current password"
                className="w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                New Password
              </span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                placeholder="At least 8 characters"
                className="w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Confirm New Password
              </span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                placeholder="Re-enter new password"
                className="w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 rounded-2xl bg-[var(--text-primary)] hover:opacity-90 disabled:opacity-50 text-[var(--bg-card)] text-xs font-bold shadow-xs transition cursor-pointer"
            >
              {savingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* ── Notification Preferences ──────────────────────────────── */}
      <section className="space-y-2">
        <ScheduleNotificationToggle />
      </section>

      {/* ── Care, Consent & Safety Shortcuts ──────────────────────── */}
      <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Care, Privacy &amp; Emergency Settings
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Quick access to your tracking journey, doctor data-sharing consent, and SOS contacts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)]">
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)]">Tracking Journey</p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                {getJourneyLabel(user?.onboardingType || null)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {user?.onboardingType === 'pregnant' && onOpenLmpModal && (
                <button
                  type="button"
                  onClick={onOpenLmpModal}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-rose-400 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                >
                  Edit LMP
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSwitchModal}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Switch
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60">
            <div>
              <p className="text-xs font-bold text-rose-700 dark:text-rose-400">
                SOS Emergency Contacts
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Manage quick-call family &amp; trusted contacts.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSOSModal}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              Manage
            </button>
          </div>

          {onOpenDoctors && (
            <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)]">
              <div>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  Primary Doctor &amp; Consent
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Control shared pregnancy &amp; medical record access.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDoctors}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                Open
              </button>
            </div>
          )}

          {onOpenCare && (
            <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)]">
              <div>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  Care Overview
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Review shared notes, prescriptions &amp; follow-ups.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCare}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-emerald-400 text-xs font-bold text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                Open
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
