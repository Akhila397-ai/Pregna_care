import React, { useEffect, useMemo, useState } from 'react';
import { ConfirmModal } from '@/features/admin/components/ConfirmModal';
import { useSymptoms } from '../hooks/useSymptoms';
import type { CreateSymptomPayload, SymptomEntry } from '../types/symptom.types';
import { SymptomSummaryCards } from './SymptomSummaryCards';
import { SymptomTrendsCharts } from './SymptomTrendsCharts';
import { SymptomHistoryList } from './SymptomHistoryList';
import { SymptomFormModal } from './SymptomFormModal';

export const SymptomsTrackerView: React.FC = () => {
  const {
    items,
    pagination,
    analytics,
    filters,
    loading,
    analyticsLoading,
    saving,
    deleting,
    error,
    successMessage,
    loadSymptoms,
    loadAnalytics,
    updateFilters,
    clearFilters,
    clearMessages,
    createSymptom,
    editSymptom,
    removeSymptom,
  } = useSymptoms();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<SymptomEntry | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<SymptomEntry | null>(null);

  useEffect(() => {
    void loadSymptoms(filters);
  }, [filters, loadSymptoms]);

  useEffect(() => {
    void loadAnalytics({
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    });
  }, [filters.startDate, filters.endDate, loadAnalytics]);

  const urgentEntries = useMemo(
    () => items.filter((entry) => entry.isUrgentWarning),
    [items]
  );

  const openCreateModal = () => {
    clearMessages();
    setEditingEntry(null);
    setModalOpen(true);
  };

  const openEditModal = (entry: SymptomEntry) => {
    clearMessages();
    setEditingEntry(entry);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingEntry(null);
  };

  const refreshAll = (targetFilters = filters) => {
    void loadSymptoms(targetFilters);
    void loadAnalytics({
      startDate: targetFilters.startDate || undefined,
      endDate: targetFilters.endDate || undefined,
    });
  };

  const handleFormSubmit = async (payload: CreateSymptomPayload) => {
    if (editingEntry) {
      const ok = await editSymptom(editingEntry.id, {
        ...payload,
        notes: payload.notes ?? null,
      });
      if (ok) {
        closeModal();
        refreshAll();
      }
      return;
    }

    const ok = await createSymptom(payload);
    if (ok) {
      closeModal();
      const firstPageFilters = { ...filters, page: 1 };
      if (filters.page !== 1) {
        updateFilters({ page: 1 });
      }
      refreshAll(firstPageFilters);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEntry) return;
    const ok = await removeSymptom(deletingEntry.id);
    if (ok) {
      setDeletingEntry(null);
      const nextPage =
        items.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      const nextFilters = { ...filters, page: nextPage };
      if (nextPage !== filters.page) {
        updateFilters({ page: nextPage });
      }
      refreshAll(nextFilters);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-2">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)]">
            Symptoms Tracker
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Monitor and understand your pregnancy symptoms.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
        >
          + Log New Symptom
        </button>
      </div>

      {/* Medical Safety Disclaimer */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200">
        <span className="font-bold">Medical Disclaimer:</span> Tracking your symptoms helps you share accurate updates with your doctor, but it is{' '}
        <strong>not a medical diagnosis</strong>. Always contact your healthcare provider if you have concerns about how you feel.
      </div>

      {/* Urgent Warning Banner if high-concern symptoms are present */}
      {urgentEntries.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <p className="font-bold">⚠️ Attention Required for Recent Symptoms</p>
          <p className="mt-1">
            One or more logged symptoms (such as severe headache, significant swelling, severe abdominal pain, bleeding, or difficulty breathing) may need urgent medical evaluation. Please contact your healthcare provider or seek emergency care immediately.
          </p>
        </div>
      )}

      {/* Feedback Notifications */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={clearMessages}
            aria-label="Dismiss notification"
            className="cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={clearMessages}
            aria-label="Dismiss error"
            className="cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <SymptomSummaryCards analytics={analytics} loading={analyticsLoading} />

      {/* Visual Trends */}
      <SymptomTrendsCharts analytics={analytics} loading={analyticsLoading} />

      {/* History List */}
      <SymptomHistoryList
        items={items}
        pagination={pagination}
        filters={filters}
        loading={loading}
        onFilterChange={updateFilters}
        onClearFilters={clearFilters}
        onEdit={openEditModal}
        onRequestDelete={setDeletingEntry}
        onLogNew={openCreateModal}
      />

      {/* Create / Edit Modal */}
      {modalOpen && (
        <SymptomFormModal
          key={editingEntry?.id ?? 'new-symptom'}
          initial={editingEntry}
          saving={saving}
          serverError={error}
          onClose={closeModal}
          onSubmit={handleFormSubmit}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingEntry)}
        title="Delete Symptom Entry"
        message={
          deletingEntry
            ? `Are you sure you want to delete "${deletingEntry.symptomName}" logged on ${deletingEntry.date}? This action cannot be undone.`
            : ''
        }
        confirmText="Delete"
        confirmVariant="danger"
        isLoading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeletingEntry(null)}
      />
    </div>
  );
};
