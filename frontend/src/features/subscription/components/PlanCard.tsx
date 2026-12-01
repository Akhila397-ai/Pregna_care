import React from 'react';
import { SubscriptionPlan } from '../types/subscription.types';

interface PlanCardProps {
  plan: SubscriptionPlan;
  onSubscribe: (planId: string) => void;
  disabled?: boolean;
  loading?: boolean;
}

const formatPrice = (price: number, currency: string): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(price);

export const PlanCard: React.FC<PlanCardProps> = ({ plan, onSubscribe, disabled, loading }) => (
  <div className="flex flex-col rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-6 shadow-xs">
    <h3 className="text-lg font-black text-[var(--text-primary)]">{plan.name}</h3>
    {plan.description && <p className="mt-1 text-sm text-[var(--text-secondary)]">{plan.description}</p>}

    <p className="mt-5">
      <span className="text-3xl font-black text-[var(--text-primary)]">{formatPrice(plan.price, plan.currency)}</span>
      <span className="ml-1 text-sm font-semibold text-[var(--text-muted)]">/ {plan.durationDays} days</span>
    </p>

    <ul className="mt-5 space-y-2.5 flex-1">
      {plan.features.map((feature) => (
        <li key={feature} className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
          <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          {feature}
        </li>
      ))}
    </ul>

    <button
      type="button"
      onClick={() => onSubscribe(plan.id)}
      disabled={disabled || loading}
      className="mt-6 w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
    >
      {loading ? 'Please wait...' : 'Subscribe'}
    </button>
  </div>
);