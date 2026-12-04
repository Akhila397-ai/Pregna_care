
import React, { useEffect, useState } from "react";
import { pushNotificationService } from "@/features/services/pushNotification.service";

type NotificationPermissionStatus =
  | NotificationPermission
  | "unsupported";

// Convert VAPID public key into Uint8Array
const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = "=".repeat(
    (4 - (base64String.length % 4)) % 4
  );

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(rawData, (char) =>
    char.charCodeAt(0)
  );
};

export const ScheduleNotificationToggle: React.FC = () => {
  const [enabled, setEnabled] = useState(false);

  const [supported, setSupported] = useState(
    typeof window !== "undefined" &&
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window
  );

  const [permission, setPermission] =
    useState<NotificationPermissionStatus>(
      typeof window !== "undefined" &&
        "Notification" in window
        ? Notification.permission
        : "unsupported"
    );

  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  // Check browser support and existing subscription
  useEffect(() => {
    let active = true;

    const checkSubscription = async () => {
      try {
        const browserSupported =
          "Notification" in window &&
          "serviceWorker" in navigator &&
          "PushManager" in window;

        if (!browserSupported) {
          if (active) {
            setSupported(false);
            setPermission("unsupported");
          }
          return;
        }

        const currentPermission =
          await pushNotificationService.getPermission();

        if (!active) return;

        setSupported(true);
        setPermission(currentPermission);

        if (currentPermission !== "granted") {
          setEnabled(false);
          return;
        }

        const registration =
          await navigator.serviceWorker.ready;

        if (!active) return;

        const subscription =
          await registration.pushManager.getSubscription();

        if (active) {
          setEnabled(Boolean(subscription));
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to check notification settings."
          );
        }
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    };

    void checkSubscription();

    return () => {
      active = false;
    };
  }, []);

  // Enable / Disable browser notifications
  const handleToggle = async () => {
    if (loading || initializing || !supported) return;

    setLoading(true);
    setError(null);
    setMessage("");

    try {
      if (enabled) {
        // Get existing subscription
        const registration =
          await navigator.serviceWorker.ready;

        const subscription =
          await registration.pushManager.getSubscription();

        if (subscription) {
          // Remove subscription from backend first
          await pushNotificationService.unsubscribe(
            subscription.endpoint
          );

          // Unsubscribe from browser Push API
          await subscription.unsubscribe();
        }

        setEnabled(false);
        setMessage(
          "Browser notifications disabled successfully."
        );
      } else {
        // 1. Request notification permission
        const permissionResult =
          await Notification.requestPermission();

        setPermission(permissionResult);

        if (permissionResult !== "granted") {
          throw new Error(
            "Notification permission was not granted."
          );
        }

        // 2. Register Service Worker
        const registration =
          await navigator.serviceWorker.register("/sw.js");

        await navigator.serviceWorker.ready;

        // 3. Get VAPID public key
        const vapidPublicKey =
          import.meta.env.VITE_VAPID_PUBLIC_KEY;

        if (!vapidPublicKey) {
          throw new Error(
            "VAPID public key is missing. Check frontend .env."
          );
        }

        // 4. Check for an existing subscription
        let subscription =
          await registration.pushManager.getSubscription();

        // 5. Create subscription if one does not exist
        if (!subscription) {
         const vapidKey = urlBase64ToUint8Array(vapidPublicKey);

        subscription =
          await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: vapidKey.buffer as ArrayBuffer,
          });
        }

        // 6. Save subscription in backend
        await pushNotificationService.subscribe(
          subscription
        );

        setEnabled(true);
        setPermission(Notification.permission);

        setMessage(
          "Browser notifications enabled successfully!"
        );
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update notification settings."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mb-5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30">
            <span className="text-lg" aria-hidden="true">
              🔔
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Pregnancy reminders
            </h3>

            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Receive browser notifications for your scheduled tasks.
            </p>

            <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
              {initializing
                ? "Checking notification settings..."
                : !supported
                  ? "Browser notifications are not supported."
                  : permission === "denied"
                    ? "Notification permission is blocked."
                    : enabled
                      ? "Notifications are enabled on this device."
                      : "Notifications are currently disabled."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          disabled={loading || initializing || !supported}
          aria-pressed={enabled}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            enabled
              ? "border border-rose-200 text-rose-600 hover:bg-rose-50"
              : "bg-emerald-600 text-white hover:bg-emerald-700"
          }`}
        >
          {initializing
            ? "Checking..."
            : loading
              ? "Please wait..."
              : enabled
                ? "Disable"
                : "Enable notifications"}
        </button>
      </div>

      {message && (
        <p
          role="status"
          className="mt-3 text-xs font-medium text-emerald-600"
        >
          {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 text-xs font-medium text-rose-600"
        >
          {error}
        </p>
      )}

      {!supported && (
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Please use a browser that supports push notifications.
        </p>
      )}

      {permission === "denied" && supported && (
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Please allow notifications from your browser's site
          settings, then refresh this page.
        </p>
      )}
    </section>
  );
};
