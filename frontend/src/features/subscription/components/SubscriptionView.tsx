
import React, { useEffect, useState } from 'react';
import { useSubscription } from '../hooks/useSubscription';
import { PlanCard } from './PlanCard';

const DAY_MS = 24 * 60 * 60 * 1000;

const formatDate = (value?: string): string =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    : '';

export const SubscriptionView: React.FC = () => {
  const {
    plans,
    subscription,
    isPremium,
    loading,
    paying,
    error,
    loadPlans,
    subscribe,
    clearError,
  } = useSubscription();

  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    clearError();
    void loadPlans();
  }, [loadPlans, clearError]);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setCurrentTime(Date.now());
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [subscription?.endDate]);

  if (isPremium && subscription) {
    const endDate = subscription.endDate
      ? new Date(subscription.endDate)
      : null;

    const daysLeft =
      endDate && currentTime !== null
        ? Math.max(
          0,
          Math.ceil((endDate.getTime() - currentTime) / DAY_MS),
        )
        : 0;

    return (
      <div className="max-w-xl mx-auto py-10 space-y-5">
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
          Premium Membership
        </h1>

        <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-6 space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Active
          </span>

          <p className="text-lg font-black text-[var(--text-primary)]">
            {subscription.plan?.name ?? 'Premium'}
          </p>

          <p className="text-sm text-[var(--text-secondary)]">
            Valid until{' '}
            <span className="font-bold">
              {formatDate(subscription.endDate)}
            </span>{' '}
            ({daysLeft} {daysLeft === 1 ? 'day' : 'days'} left)
          </p>

          {subscription.plan && subscription.plan.features.length > 0 && (
            <ul className="pt-2 text-sm text-[var(--text-secondary)] list-disc list-inside space-y-1">
              {subscription.plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
          Go Premium
        </h1>

        <p className="text-sm text-[var(--text-secondary)]">
          Unlock the AI Assistant and Daily Schedule with a PregnaCare Premium plan.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading && plans.length === 0 ? (
        <p className="text-center text-sm text-[var(--text-muted)]">
          Loading plans...
        </p>
      ) : plans.length === 0 ? (
        <p className="text-center text-sm text-[var(--text-muted)]">
          No plans are available right now.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onSubscribe={subscribe}
              disabled={paying}
              loading={paying}
            />
          ))}
        </div>
      )}
    </div>
  );
};

