import React, { useEffect, useState } from 'react';
import { confirmAction } from '@/shared/utils/confirmDialog';
import { getFriendlyErrorMessage, notify } from '@/shared/utils/notify';
import { useAdmin } from '../hooks/useAdmin';
import type {
  AdminSubscriptionPlan,
  AdminSubscriptionStatus,
} from '../types/admin.types';

const SUB_STATUS_META: Record<
  AdminSubscriptionStatus,
  { label: string; badge: string }
> = {
  active: {
    label: 'Active',
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
  pending: {
    label: 'Pending',
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  expired: {
    label: 'Expired',
    badge:
      'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  },
  cancelled: {
    label: 'Cancelled',
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  },
};

const PAYMENT_STATUS_META = {
  paid: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  created: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  failed: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  none: 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
};

export const AdminPremiumSection: React.FC = () => {
  const {
    premiumOverview,
    premiumOverviewLoading,
    premiumOverviewError,
    plans,
    plansLoading,
    plansError,
    subscriptions,
    subscriptionsPagination,
    subscriptionsLoading,
    subscriptionsError,
    actionLoading,
    getPremiumOverview,
    getAllPlans,
    createPlan,
    updatePlan,
    getSubscriptions,
  } = useAdmin();

  const [activeTab, setActiveTab] = useState<'plans' | 'subscriptions'>('plans');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Plan modal state
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminSubscriptionPlan | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [currencyInput, setCurrencyInput] = useState('INR');
  const [durationInput, setDurationInput] = useState('30');
  const [featuresInput, setFeaturesInput] = useState('');
  const [isActiveInput, setIsActiveInput] = useState(true);
  const [planFormError, setPlanFormError] = useState<string | null>(null);

  // Subscription filters
  const [subPage, setSubPage] = useState(1);
  const [subSearchInput, setSubSearchInput] = useState('');
  const [appliedSubSearch, setAppliedSubSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState<AdminSubscriptionStatus | ''>('');
  const [subSort, setSubSort] = useState<'newest' | 'oldest'>('newest');
  const subLimit = 10;

  useEffect(() => {
    void getPremiumOverview().catch(() => undefined);
    void getAllPlans().catch(() => undefined);
  }, [getPremiumOverview, getAllPlans]);

  useEffect(() => {
    if (activeTab !== 'subscriptions') return;
    void getSubscriptions({
      page: subPage,
      limit: subLimit,
      search: appliedSubSearch || undefined,
      status: subStatusFilter || undefined,
      sort: subSort,
    }).catch(() => undefined);
  }, [
    activeTab,
    getSubscriptions,
    subPage,
    subLimit,
    appliedSubSearch,
    subStatusFilter,
    subSort,
  ]);

  const openCreatePlanModal = () => {
    setEditingPlan(null);
    setNameInput('');
    setDescriptionInput('');
    setPriceInput('');
    setCurrencyInput('INR');
    setDurationInput('30');
    setFeaturesInput('');
    setIsActiveInput(true);
    setPlanFormError(null);
    setPlanModalOpen(true);
  };

  const openEditPlanModal = (plan: AdminSubscriptionPlan) => {
    setEditingPlan(plan);
    setNameInput(plan.name);
    setDescriptionInput(plan.description || '');
    setPriceInput(String(plan.price));
    setCurrencyInput(plan.currency);
    setDurationInput(String(plan.durationDays));
    setFeaturesInput(plan.features.join('\n'));
    setIsActiveInput(plan.isActive);
    setPlanFormError(null);
    setPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionLoading) return;

    const trimmedName = nameInput.trim();
    const numericPrice = Number(priceInput);
    const numericDuration = Number(durationInput);
    const trimmedCurrency = currencyInput.trim().toUpperCase();
    const features = featuresInput
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    if (trimmedName.length < 2) {
      setPlanFormError('Plan name must be at least 2 characters.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setPlanFormError('Price must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(numericDuration) || numericDuration < 1) {
      setPlanFormError('Duration must be a whole number of at least 1 day.');
      return;
    }
    if (trimmedCurrency.length !== 3) {
      setPlanFormError('Currency must be a 3-letter ISO code (e.g., INR).');
      return;
    }

    setPlanFormError(null);
    setSuccessMessage(null);
    try {
      const payload = {
        name: trimmedName,
        description: descriptionInput.trim() || undefined,
        price: numericPrice,
        currency: trimmedCurrency,
        durationDays: numericDuration,
        features,
        isActive: isActiveInput,
      };
      if (editingPlan) {
        await updatePlan(editingPlan.id, payload);
        setSuccessMessage(`Updated plan "${trimmedName}".`);
      } else {
        await createPlan(payload);
        setSuccessMessage(`Created plan "${trimmedName}".`);
      }
      setPlanModalOpen(false);
      void getPremiumOverview().catch(() => undefined);
    } catch (err: unknown) {
      setPlanFormError(
        typeof err === 'string' ? err : 'Failed to save subscription plan.'
      );
    }
  };

  const handleTogglePlanStatus = async (plan: AdminSubscriptionPlan) => {
    if (actionLoading) return;
    if (plan.isActive) {
      const confirmed = await confirmAction({
        title: `Deactivate "${plan.name}"?`,
        text: 'New users will no longer be able to subscribe to this plan, while existing active subscribers remain unaffected.',
        confirmText: 'Deactivate Plan',
        variant: 'warning',
      });
      if (!confirmed) return;
    }
    setSuccessMessage(null);
    try {
      await updatePlan(plan.id, { isActive: !plan.isActive });
      const msg = `${plan.name} is now ${!plan.isActive ? 'active' : 'inactive'}.`;
      setSuccessMessage(msg);
      notify.success(msg);
      void getPremiumOverview().catch(() => undefined);
    } catch (err: unknown) {
      notify.error(
        getFriendlyErrorMessage(err, 'Failed to update subscription plan status.')
      );
    }
  };

  const revenueSummaryText =
    premiumOverview && premiumOverview.verifiedRevenue.length > 0
      ? premiumOverview.verifiedRevenue
          .map((r) => `${r.currency} ${r.amount.toLocaleString()}`)
          .join(' · ')
      : 'INR 0';

  return (
    <section className="bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-primary)] shadow-xs space-y-5 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Premium &amp; Subscription Management
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Manage Pregnancy Planner plans and monitor verified Razorpay subscriptions.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[var(--bg-muted)] rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'plans'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Plans ({plans.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('subscriptions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'subscriptions'
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Subscriptions
            </button>
          </div>

          {activeTab === 'plans' && (
            <button
              type="button"
              onClick={openCreatePlanModal}
              disabled={actionLoading}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
            >
              + New Plan
            </button>
          )}
        </div>
      </div>

      {successMessage && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span>{successMessage}</span>
          <button type="button" onClick={() => setSuccessMessage(null)} className="font-bold">
            ✕
          </button>
        </div>
      )}

      {premiumOverviewError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
          {premiumOverviewError}
        </div>
      )}

      {/* Overview KPIs */}
      {premiumOverviewLoading && !premiumOverview ? (
        <div className="py-6 text-center text-xs text-[var(--text-muted)]">
          Loading premium overview...
        </div>
      ) : premiumOverview ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            {
              label: 'Total Plans',
              value: premiumOverview.totalPlans,
              sub: `${premiumOverview.activePlans} active`,
            },
            {
              label: 'Active Subs',
              value: premiumOverview.activeSubscriptions,
              sub: `${premiumOverview.premiumUsers} premium users`,
            },
            {
              label: 'Expired Subs',
              value: premiumOverview.expiredSubscriptions,
              sub: 'Ended validity',
            },
            {
              label: 'Cancelled Subs',
              value: premiumOverview.cancelledSubscriptions,
              sub: 'Cancelled records',
            },
            {
              label: 'Total Subs',
              value: premiumOverview.totalSubscriptions,
              sub: `${premiumOverview.pendingSubscriptions} pending`,
            },
            {
              label: 'Verified Revenue',
              value: revenueSummaryText,
              sub: 'From paid records only',
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3.5"
            >
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                {item.label}
              </p>
              <p className="mt-1 text-lg font-black text-[var(--text-primary)] truncate">
                {item.value}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                {item.sub}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {/* Tab Content */}
      {activeTab === 'plans' ? (
        <>
          {plansError && (
            <p className="text-xs text-rose-600">{plansError}</p>
          )}
          {plansLoading && plans.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              Loading subscription plans...
            </div>
          ) : plans.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-primary)] rounded-xl">
              No subscription plans configured yet. Click &ldquo;+ New Plan&rdquo; to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {plan.name}
                        </h3>
                        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {plan.currency} {plan.price} / {plan.durationDays} days
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          plan.isActive
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {plan.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    {plan.description && (
                      <p className="text-xs text-[var(--text-secondary)] mt-2">
                        {plan.description}
                      </p>
                    )}

                    {plan.features.length > 0 && (
                      <ul className="mt-2.5 space-y-1 text-[11px] text-[var(--text-secondary)]">
                        {plan.features.map((feat, idx) => (
                          <li key={idx}>• {feat}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
                    <button
                      type="button"
                      onClick={() => openEditPlanModal(plan)}
                      disabled={actionLoading}
                      className="px-2.5 py-1 rounded-lg border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleTogglePlanStatus(plan)}
                      disabled={actionLoading}
                      className="px-2.5 py-1 rounded-lg border border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition disabled:opacity-50"
                    >
                      {plan.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Subscription Monitoring Filters */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (subscriptionsLoading) return;
              setSubPage(1);
              setAppliedSubSearch(subSearchInput.trim());
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
          >
            <div className="lg:col-span-5 flex gap-2">
              <input
                type="text"
                value={subSearchInput}
                onChange={(e) => setSubSearchInput(e.target.value)}
                placeholder="Search patient name, email, or plan..."
                disabled={subscriptionsLoading}
                className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={subscriptionsLoading}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                Search
              </button>
            </div>
            <div className="lg:col-span-4">
              <select
                value={subStatusFilter}
                disabled={subscriptionsLoading}
                onChange={(e) => {
                  setSubPage(1);
                  setSubStatusFilter(e.target.value as AdminSubscriptionStatus | '');
                }}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500"
              >
                <option value="">All Subscription Statuses</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="expired">Expired</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="lg:col-span-3">
              <select
                value={subSort}
                disabled={subscriptionsLoading}
                onChange={(e) => {
                  setSubPage(1);
                  setSubSort(e.target.value as 'newest' | 'oldest');
                }}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </form>

          {subscriptionsError && (
            <p className="text-xs text-rose-600">{subscriptionsError}</p>
          )}

          {subscriptionsLoading ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              Loading subscriptions...
            </div>
          ) : subscriptions.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-primary)] rounded-xl">
              No subscriptions found matching the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-primary)] text-[var(--text-muted)]">
                    <th className="py-2.5 pr-3 font-semibold">Patient</th>
                    <th className="py-2.5 pr-3 font-semibold">Plan</th>
                    <th className="py-2.5 pr-3 font-semibold">Status</th>
                    <th className="py-2.5 pr-3 font-semibold">Start / Expiry</th>
                    <th className="py-2.5 font-semibold">Verified Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-primary)]">
                  {subscriptions.map((sub) => {
                    const subMeta = SUB_STATUS_META[sub.status];
                    const payBadge = PAYMENT_STATUS_META[sub.paymentStatus];
                    return (
                      <tr key={sub.id} className="hover:bg-[var(--bg-muted)]/40 transition">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {sub.patientName || 'Patient'}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {sub.patientEmail || sub.userId.slice(-6)}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[var(--text-primary)]">
                            {sub.planName}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {sub.planCurrency} {sub.planPrice} · {sub.durationDays}d
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${subMeta.badge}`}
                          >
                            {subMeta.label}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-[var(--text-secondary)]">
                          {sub.startDate
                            ? `${new Date(sub.startDate).toLocaleDateString()} → ${
                                sub.endDate
                                  ? new Date(sub.endDate).toLocaleDateString()
                                  : '—'
                              }`
                            : 'Not activated'}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${payBadge}`}
                          >
                            {sub.paymentStatus}
                          </span>
                          {sub.paymentStatus === 'paid' && sub.paymentAmount !== null && (
                            <span className="ml-2 text-[11px] text-[var(--text-secondary)]">
                              {sub.paymentCurrency} {sub.paymentAmount}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {subscriptionsPagination && subscriptionsPagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-primary)] text-xs">
              <p className="text-[var(--text-secondary)]">
                Page {subscriptionsPagination.page} of {subscriptionsPagination.totalPages} ({subscriptionsPagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!subscriptionsPagination.hasPrevPage || subscriptionsLoading}
                  onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-primary)] text-[var(--text-secondary)] disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!subscriptionsPagination.hasNextPage || subscriptionsLoading}
                  onClick={() => setSubPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-primary)] text-[var(--text-secondary)] disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create / Edit Plan Modal */}
      {planModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePlan}
            className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] shadow-2xl w-full max-w-lg p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {editingPlan ? 'Edit Subscription Plan' : 'Create Subscription Plan'}
              </h3>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="text-[var(--text-secondary)] font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  Plan Name *
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g., Pregnancy Planner Pro"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-[var(--text-primary)] outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  Price *
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  placeholder="499"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-[var(--text-primary)] outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  Currency *
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={currencyInput}
                  onChange={(e) => setCurrencyInput(e.target.value.toUpperCase())}
                  placeholder="INR"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-[var(--text-primary)] outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  Duration (Days) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={durationInput}
                  onChange={(e) => setDurationInput(e.target.value)}
                  placeholder="30"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-[var(--text-primary)] outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-5">
                <input
                  id="plan-active-checkbox"
                  type="checkbox"
                  checked={isActiveInput}
                  onChange={(e) => setIsActiveInput(e.target.checked)}
                />
                <label htmlFor="plan-active-checkbox" className="font-semibold text-[var(--text-primary)]">
                  Active Plan
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={descriptionInput}
                  onChange={(e) => setDescriptionInput(e.target.value)}
                  placeholder="Full Pregnancy Planner & reminder features"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-[var(--text-primary)] outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={featuresInput}
                  onChange={(e) => setFeaturesInput(e.target.value)}
                  placeholder={'Daily task reminders\nAI pregnancy assistant'}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-muted)] text-[var(--text-primary)] outline-none focus:border-emerald-500 resize-none"
                />
              </div>
            </div>

            {planFormError && <p className="text-rose-500">{planFormError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl border border-[var(--border-primary)] text-[var(--text-secondary)] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
              >
                {actionLoading ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
