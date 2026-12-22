import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '@/features/auth/api/auth.api';
import { getAuthErrorMessage } from '@/app/store/slices/auth.slice';
import { notificationApi } from '@/features/notifications/api/notification.api';
import { pushNotificationService } from '@/features/services/pushNotification.service';
import type { DoctorDashboardResponse } from '../types/doctor.types';

type BrowserPermissionStatus = NotificationPermission | 'unsupported';

const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from(rawData, (char) => char.charCodeAt(0));
};

interface DoctorSettingsViewProps {
  dashboard: DoctorDashboardResponse | null;
  onOpenProfile: () => void;
  onBackToDashboard: () => void;
}

export const DoctorSettingsView: React.FC<DoctorSettingsViewProps> = ({
  dashboard,
  onOpenProfile,
  onBackToDashboard,
}) => {
  // Password change state
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [savingPassword, setSavingPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Push notification preferences state
  const [pushPreferenceEnabled, setPushPreferenceEnabled] =
    useState<boolean>(true);
  const [browserSubscribed, setBrowserSubscribed] = useState<boolean>(false);
  const [browserSupported, setBrowserSupported] = useState<boolean>(false);
  const [browserPermission, setBrowserPermission] =
    useState<BrowserPermissionStatus>('unsupported');
  const [loadingPreferences, setLoadingPreferences] = useState<boolean>(true);
  const [updatingPreferences, setUpdatingPreferences] =
    useState<boolean>(false);
  const [testingPush, setTestingPush] = useState<boolean>(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [pushSuccess, setPushSuccess] = useState<string | null>(null);

  const loadNotificationSettings = useCallback(async () => {
    setLoadingPreferences(true);
    setPushError(null);
    try {
      const pref = await notificationApi.getPreferences();
      setPushPreferenceEnabled(pref.pushNotificationsEnabled);

      const supported =
        typeof window !== 'undefined' &&
        'Notification' in window &&
        'serviceWorker' in navigator &&
        'PushManager' in window;
      setBrowserSupported(supported);

      if (!supported) {
        setBrowserPermission('unsupported');
        setBrowserSubscribed(false);
        return;
      }

      const perm = await pushNotificationService.getPermission();
      setBrowserPermission(perm);

      if (perm === 'granted') {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        setBrowserSubscribed(Boolean(sub));
      } else {
        setBrowserSubscribed(false);
      }
    } catch (err: unknown) {
      setPushError(
        getAuthErrorMessage(
          err,
          'Unable to load persisted notification preferences.'
        )
      );
    } finally {
      setLoadingPreferences(false);
    }
  }, []);

  useEffect(() => {
    void loadNotificationSettings();
  }, [loadNotificationSettings]);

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

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(newPassword)) {
      setPasswordError(
        'New password must contain at least one uppercase letter, one lowercase letter, and one number.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        'New password must be different from your current password.'
      );
      return;
    }

    setSavingPassword(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(
        res.message ||
          'Password updated successfully. Other active sessions have been signed out.'
      );
    } catch (err: unknown) {
      setPasswordError(
        getAuthErrorMessage(err, 'Unable to update your password.')
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleTogglePushPreference = async () => {
    if (loadingPreferences || updatingPreferences) return;
    setUpdatingPreferences(true);
    setPushError(null);
    setPushSuccess(null);

    const nextEnabled = !pushPreferenceEnabled;

    try {
      if (nextEnabled) {
        let subscriptionWarning: string | null = null;

        if (browserSupported) {
          const permissionResult = await Notification.requestPermission();
          setBrowserPermission(permissionResult);

          if (permissionResult !== 'granted') {
            setPushError(
              'Browser notification permission was denied. Enable notifications for this site in your browser settings to receive desktop alerts.'
            );
            return;
          }

          const registration = await navigator.serviceWorker.register('/sw.js');
          await navigator.serviceWorker.ready;
          const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

          if (!vapidPublicKey) {
            subscriptionWarning =
              'Account push preference enabled, but VITE_VAPID_PUBLIC_KEY is missing for this browser.';
          } else {
            let subscription = await registration.pushManager.getSubscription();
            if (!subscription) {
              const keyBytes = urlBase64ToUint8Array(vapidPublicKey);
              subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: new Uint8Array(keyBytes),
              });
            }
            await pushNotificationService.subscribe(subscription);
            setBrowserSubscribed(true);
          }
        }

        const updated = await notificationApi.updatePreferences(true);
        setPushPreferenceEnabled(updated.pushNotificationsEnabled);
        setPushSuccess(
          subscriptionWarning ||
            'Push notifications enabled and saved to your doctor account.'
        );
      } else {
        if (browserSupported && browserPermission === 'granted') {
          try {
            const registration = await navigator.serviceWorker.ready;
            const subscription =
              await registration.pushManager.getSubscription();
            if (subscription) {
              await pushNotificationService.unsubscribe(subscription.endpoint);
              await subscription.unsubscribe();
            }
            setBrowserSubscribed(false);
          } catch {
            // Backend preference update below still stops push delivery
          }
        }

        const updated = await notificationApi.updatePreferences(false);
        setPushPreferenceEnabled(updated.pushNotificationsEnabled);
        setPushSuccess(
          'Push notifications disabled. In-app clinical alerts remain available in your Notification Center.'
        );
      }
    } catch (err: unknown) {
      setPushError(
        getAuthErrorMessage(err, 'Unable to update push notification preference.')
      );
    } finally {
      setUpdatingPreferences(false);
    }
  };

  const handleSendTestPush = async () => {
    setTestingPush(true);
    setPushError(null);
    setPushSuccess(null);
    try {
      const res = await pushNotificationService.sendTestNotification();
      setPushSuccess(
        res.data?.message || 'Test push notification dispatched to your browser.'
      );
    } catch (err: unknown) {
      setPushError(
        getAuthErrorMessage(
          err,
          'Unable to send test notification. Ensure browser permission and subscription are active.'
        )
      );
    } finally {
      setTestingPush(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[var(--text-primary)]">
            Account & Security Settings
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Manage your login password and persisted push notification delivery
            preferences.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* Account Overview Banner */}
      {dashboard && (
        <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-[var(--text-primary)]">
                Dr. {dashboard.name}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                Verified Practitioner
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {dashboard.email} • Reg. #{dashboard.application.registrationNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-4 py-2 rounded-xl border border-[var(--border-primary)] hover:border-emerald-500 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer shrink-0 self-start sm:self-auto"
          >
            Edit Profile & Availability →
          </button>
        </section>
      )}

      {/* Password Change Section */}
      <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 space-y-5">
        <div>
          <h3 className="text-base font-black text-[var(--text-primary)]">
            Change Password
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Use a strong password (minimum 8 characters, including uppercase,
            lowercase, and a number). Updating your password invalidates old
            refresh sessions.
          </p>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300"
          >
            {passwordError}
          </div>
        )}

        {passwordSuccess && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            {passwordSuccess}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[var(--text-secondary)]">
                Current Password
              </span>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Current password"
                className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[var(--text-secondary)]">
                New Password
              </span>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Min 8 chars, Aa1"
                className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[var(--text-secondary)]">
                Confirm New Password
              </span>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-emerald-500"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
            >
              {savingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Push Notification Preferences Section */}
      <section className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Push Notification Preferences
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Control whether browser push notifications are delivered for
              submitted patient test reports, appointment requests, and urgent
              updates. This setting is stored on your account across sessions.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={pushPreferenceEnabled}
            aria-label="Toggle push notifications"
            disabled={loadingPreferences || updatingPreferences}
            onClick={() => void handleTogglePushPreference()}
            className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
              pushPreferenceEnabled
                ? 'bg-emerald-600 border-emerald-600'
                : 'bg-[var(--bg-surface)] border-[var(--border-primary)]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                pushPreferenceEnabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
            <span className="text-[11px] text-[var(--text-muted)]">
              Account Push Status
            </span>
            <p className="font-bold text-[var(--text-primary)]">
              {loadingPreferences
                ? 'Loading...'
                : pushPreferenceEnabled
                  ? 'Enabled'
                  : 'Disabled'}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
            <span className="text-[11px] text-[var(--text-muted)]">
              Browser Permission
            </span>
            <p className="font-bold capitalize text-[var(--text-primary)]">
              {browserPermission}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-primary)] space-y-1">
            <span className="text-[11px] text-[var(--text-muted)]">
              Device Subscription
            </span>
            <p className="font-bold text-[var(--text-primary)]">
              {browserSupported
                ? browserSubscribed
                  ? 'Subscribed on this browser'
                  : 'Not subscribed'
                : 'Browser Push unsupported'}
            </p>
          </div>
        </div>

        {pushError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300"
          >
            {pushError}
          </div>
        )}

        {pushSuccess && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            {pushSuccess}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-primary)]">
          <p className="text-[11px] text-[var(--text-muted)]">
            When disabled, PregnaCare still saves every clinical alert in your
            Notification Center without sending browser push notifications.
          </p>
          <button
            type="button"
            disabled={
              testingPush ||
              loadingPreferences ||
              !pushPreferenceEnabled ||
              !browserSubscribed
            }
            onClick={() => void handleSendTestPush()}
            className="px-4 py-2 rounded-xl border border-[var(--border-primary)] hover:border-emerald-500 disabled:opacity-50 text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
          >
            {testingPush ? 'Sending Test...' : 'Send Test Push'}
          </button>
        </div>
      </section>
    </div>
  );
};
