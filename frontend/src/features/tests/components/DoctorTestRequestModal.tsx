import React, { useState } from 'react';
import type {
  CreateTestRequestItemPayload,
  CreateTestRequestOrderPayload,
  TestRequestCategory,
  TestRequestPriority,
} from '../types/testRequest.types';
import {
  TEST_REQUEST_CATEGORY_OPTIONS,
  TEST_REQUEST_PRESETS,
  getRequestCategoryLabel,
} from '../utils/testRequest.utils';
import { todayDateKey } from '../utils/testRecord.utils';

interface DoctorTestRequestModalProps {
  patientId: string;
  patientName: string;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: CreateTestRequestOrderPayload) => Promise<void>;
}

interface DraftOrderItem extends CreateTestRequestItemPayload {
  draftId: string;
  selectedPreset: string;
}

const CUSTOM_PRESET_VALUE = '__custom__';

const inputClass =
  'w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-primary)] outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15';

const labelClass =
  'block text-[11px] font-bold text-[var(--text-secondary)] mb-1';

const createIdempotencyKey = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `order-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const createEmptyItem = (category: TestRequestCategory = 'blood_test'): DraftOrderItem => ({
  draftId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  selectedPreset: '',
  testName: '',
  category,
  priority: 'routine',
  fastingRequired: false,
  instructions: '',
  requestedDate: todayDateKey(),
  dueDate: '',
  notes: '',
});

export const DoctorTestRequestModal: React.FC<DoctorTestRequestModalProps> = ({
  patientId,
  patientName,
  saving,
  serverError,
  onClose,
  onSubmit,
}) => {
  const [items, setItems] = useState<DraftOrderItem[]>(() => [createEmptyItem()]);
  const [itemErrors, setItemErrors] = useState<
    Record<string, Record<string, string>>
  >({});

  // Single idempotency key per modal session prevents duplicate submissions on retry/double-click
  const [idempotencyKey] = useState<string>(() => createIdempotencyKey());

  const updateItem = (draftId: string, patch: Partial<DraftOrderItem>) => {
    setItems((prev) =>
      prev.map((item) =>
        item.draftId === draftId ? { ...item, ...patch } : item
      )
    );
    setItemErrors((prev) => {
      if (!prev[draftId]) return prev;
      const nextForItem = { ...prev[draftId] };
      for (const key of Object.keys(patch)) {
        delete nextForItem[key];
      }
      return { ...prev, [draftId]: nextForItem };
    });
  };

  const handlePresetChange = (draftId: string, presetValue: string) => {
    if (presetValue === CUSTOM_PRESET_VALUE) {
      updateItem(draftId, {
        selectedPreset: CUSTOM_PRESET_VALUE,
        testName: '',
      });
      return;
    }

    const preset = TEST_REQUEST_PRESETS.find((p) => p.name === presetValue);
    if (!preset) {
      updateItem(draftId, { selectedPreset: '', testName: '' });
      return;
    }

    updateItem(draftId, {
      selectedPreset: preset.name,
      testName: preset.name,
      category: preset.category,
      fastingRequired: Boolean(preset.defaultFasting),
      instructions: preset.defaultInstructions || '',
    });
  };

  const addAnotherTest = () => {
    setItems((prev) => [...prev, createEmptyItem('blood_test')]);
  };

  const removeTestItem = (draftId: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.draftId !== draftId));
    setItemErrors((prev) => {
      const copy = { ...prev };
      delete copy[draftId];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, Record<string, string>> = {};
    const seenKeys = new Set<string>();

    for (const item of items) {
      const errs: Record<string, string> = {};
      const trimmedName = item.testName.trim();

      if (!trimmedName) {
        errs.testName = 'Please select a test/scan or enter a custom test name.';
      } else if (trimmedName.length > 120) {
        errs.testName = 'Test name must be 120 characters or fewer.';
      }

      if (!item.requestedDate) {
        errs.requestedDate = 'Requested date is required.';
      }

      if (item.dueDate && item.requestedDate && item.dueDate < item.requestedDate) {
        errs.dueDate = 'Recommended due date cannot be before requested date.';
      }

      if (trimmedName && item.requestedDate) {
        const dupKey = `${trimmedName.toLowerCase()}::${item.requestedDate}`;
        if (seenKeys.has(dupKey)) {
          errs.testName = `Duplicate "${trimmedName}" for ${item.requestedDate} in this order.`;
        }
        seenKeys.add(dupKey);
      }

      if (Object.keys(errs).length > 0) {
        errors[item.draftId] = errs;
      }
    }

    if (Object.keys(errors).length > 0) {
      setItemErrors(errors);
      return;
    }

    setItemErrors({});
    await onSubmit({
      patientId,
      idempotencyKey,
      items: items.map((item) => ({
        testName: item.testName.trim(),
        category: item.category,
        priority: item.priority,
        fastingRequired: item.fastingRequired,
        instructions: item.instructions?.trim() || undefined,
        requestedDate: item.requestedDate,
        dueDate: item.dueDate || undefined,
        notes: item.notes?.trim() || undefined,
      })),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-primary)] px-5 py-4 sm:px-6">
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Doctor Investigation Order
            </span>
            <h2 className="mt-1.5 text-lg font-black text-[var(--text-primary)]">
              Request Tests & Scans for {patientName}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Add one or multiple investigations to this order. Each test has its own independent status and notifies the patient.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close test request modal"
            className="rounded-xl px-3 py-1.5 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer shrink-0"
          >
            ×
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {serverError && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {serverError}
            </div>
          )}

          {items.map((item, idx) => {
            const errs = itemErrors[item.draftId] ?? {};
            const filteredPresets = TEST_REQUEST_PRESETS.filter(
              (p) => p.category === item.category
            );
            const isCustom =
              item.selectedPreset === CUSTOM_PRESET_VALUE ||
              (item.selectedPreset === '' && item.testName.trim().length > 0 && !TEST_REQUEST_PRESETS.some((p) => p.name === item.testName));

            return (
              <div
                key={item.draftId}
                className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-surface)]/60 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-primary)]/60">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {item.testName.trim() || `Investigation #${idx + 1}`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--bg-card)] border border-[var(--border-primary)] text-[var(--text-secondary)]">
                      {getRequestCategoryLabel(item.category)}
                    </span>
                  </div>

                  {items.length > 1 && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => removeTestItem(item.draftId)}
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {/* Category & Preset/Custom Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Test Category *</label>
                    <select
                      value={item.category}
                      onChange={(e) => {
                        const nextCategory = e.target.value as TestRequestCategory;
                        updateItem(item.draftId, {
                          category: nextCategory,
                          selectedPreset:
                            item.selectedPreset === CUSTOM_PRESET_VALUE
                              ? CUSTOM_PRESET_VALUE
                              : '',
                          testName:
                            item.selectedPreset === CUSTOM_PRESET_VALUE
                              ? item.testName
                              : '',
                        });
                      }}
                      className={inputClass}
                    >
                      {TEST_REQUEST_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Test / Scan Name *</label>
                    <select
                      value={
                        isCustom ? CUSTOM_PRESET_VALUE : item.selectedPreset
                      }
                      onChange={(e) =>
                        handlePresetChange(item.draftId, e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">Select standard investigation...</option>
                      {filteredPresets.length > 0 && (
                        <optgroup label={getRequestCategoryLabel(item.category)}>
                          {filteredPresets.map((p) => (
                            <option key={p.name} value={p.name}>
                              {p.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="All Common Tests">
                        {TEST_REQUEST_PRESETS.filter(
                          (p) => p.category !== item.category
                        ).map((p) => (
                          <option key={p.name} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                      <option value={CUSTOM_PRESET_VALUE}>
                        Custom Test / Scan Name...
                      </option>
                    </select>
                  </div>
                </div>

                {/* Custom Test Name input if Custom selected */}
                {isCustom && (
                  <div>
                    <label className={labelClass}>Custom Test / Scan Name *</label>
                    <input
                      type="text"
                      value={item.testName}
                      maxLength={120}
                      onChange={(e) =>
                        updateItem(item.draftId, { testName: e.target.value })
                      }
                      placeholder="Enter custom test or scan name..."
                      className={inputClass}
                    />
                  </div>
                )}

                {errs.testName && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errs.testName}
                  </p>
                )}

                {/* Priority & Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={labelClass}>Priority *</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['routine', 'urgent'] as TestRequestPriority[]).map(
                        (prio) => {
                          const selected = item.priority === prio;
                          return (
                            <button
                              key={prio}
                              type="button"
                              onClick={() =>
                                updateItem(item.draftId, { priority: prio })
                              }
                              className={`py-2 rounded-xl text-xs font-bold border capitalize transition cursor-pointer ${
                                selected
                                  ? prio === 'urgent'
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                              }`}
                            >
                              {prio}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Requested Date *</label>
                    <input
                      type="date"
                      value={item.requestedDate}
                      onChange={(e) =>
                        updateItem(item.draftId, {
                          requestedDate: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                    {errs.requestedDate && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {errs.requestedDate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>Recommended Due Date</label>
                    <input
                      type="date"
                      value={item.dueDate || ''}
                      min={item.requestedDate || undefined}
                      onChange={(e) =>
                        updateItem(item.draftId, { dueDate: e.target.value })
                      }
                      className={inputClass}
                    />
                    {errs.dueDate && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                        {errs.dueDate}
                      </p>
                    )}
                  </div>
                </div>

                {/* Fasting checkbox + Instructions */}
                <div className="space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={item.fastingRequired}
                      onChange={(e) =>
                        updateItem(item.draftId, {
                          fastingRequired: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-[var(--border-primary)] text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Fasting required prior to sample collection / scan</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>
                        Preparation & Clinical Instructions
                      </label>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={item.instructions || ''}
                        onChange={(e) =>
                          updateItem(item.draftId, {
                            instructions: e.target.value,
                          })
                        }
                        placeholder="e.g., 8–10h fasting, full bladder before ultrasound..."
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Additional Clinical Notes</label>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={item.notes || ''}
                        onChange={(e) =>
                          updateItem(item.draftId, { notes: e.target.value })
                        }
                        placeholder="Optional context for patient or lab..."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {items.length < 15 && (
            <button
              type="button"
              disabled={saving}
              onClick={addAnotherTest}
              className="w-full py-2.5 rounded-2xl border border-dashed border-emerald-500/50 bg-emerald-500/5 hover:bg-emerald-500/10 text-xs font-bold text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
            >
              + Add Another Test or Scan to This Order ({items.length}/15)
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-primary)] px-5 py-4 sm:px-6 bg-[var(--bg-surface)]">
          <span className="text-xs text-[var(--text-muted)]">
            {items.length} investigation{items.length === 1 ? '' : 's'} in order • Notification sent to patient
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? 'Submitting Order...'
                : items.length === 1
                  ? 'Submit Test Request'
                  : `Submit ${items.length} Test Requests`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
