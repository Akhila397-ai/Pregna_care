import React, { useMemo, useState } from 'react';
import type {
  CreateSymptomPayload,
  SymptomCategory,
  SymptomEntry,
  SymptomSeverity,
} from '../types/symptom.types';
import {
  SYMPTOM_CATEGORY_OPTIONS,
  SEVERITY_OPTIONS,
  currentTimeKey,
  evaluateConcerningSymptom,
  todayDateKey,
} from '../utils/symptom.utils';

interface SymptomFormModalProps {
  initial: SymptomEntry | null;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: CreateSymptomPayload) => void;
}

const inputClass =
  'w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10';

const labelClass =
  'block text-xs font-bold text-[var(--text-secondary)] mb-1.5';

const isPresetForCategory = (category: SymptomCategory, name: string): boolean => {
  const cat = SYMPTOM_CATEGORY_OPTIONS.find((item) => item.value === category);
  return Boolean(cat?.presets.some((preset) => preset.toLowerCase() === name.toLowerCase()));
};

export const SymptomFormModal: React.FC<SymptomFormModalProps> = ({
  initial,
  saving,
  serverError,
  onClose,
  onSubmit,
}) => {
  const initialCategory: SymptomCategory = initial?.category ?? 'digestive';
  const initialName = initial?.symptomName ?? 'Nausea';
  const initialIsCustom =
    initialCategory === 'other' ||
    (initial ? !isPresetForCategory(initialCategory, initialName) : false);

  const [category, setCategory] = useState<SymptomCategory>(initialCategory);
  const [useCustomSymptom, setUseCustomSymptom] = useState<boolean>(initialIsCustom);
  const [symptomName, setSymptomName] = useState<string>(initialName);
  const [severity, setSeverity] = useState<SymptomSeverity>(
    initial?.severity ?? 'mild'
  );
  const [date, setDate] = useState<string>(initial?.date ?? todayDateKey());
  const [time, setTime] = useState<string>(initial?.time ?? currentTimeKey());
  const [notes, setNotes] = useState<string>(initial?.notes ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedCategoryMeta = useMemo(
    () =>
      SYMPTOM_CATEGORY_OPTIONS.find((item) => item.value === category) ??
      SYMPTOM_CATEGORY_OPTIONS[0],
    [category]
  );

  const safetyCheck = useMemo(
    () => evaluateConcerningSymptom(symptomName, severity, notes),
    [symptomName, severity, notes]
  );

  const handleCategoryChange = (nextCategory: SymptomCategory) => {
    setCategory(nextCategory);
    setFieldErrors((prev) => ({ ...prev, symptomName: '' }));

    const nextMeta = SYMPTOM_CATEGORY_OPTIONS.find(
      (item) => item.value === nextCategory
    );
    if (!nextMeta || nextMeta.presets.length === 0) {
      setUseCustomSymptom(true);
      if (isPresetForCategory(category, symptomName)) {
        setSymptomName('');
      }
      return;
    }

    setUseCustomSymptom(false);
    setSymptomName(nextMeta.presets[0]);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};

    const trimmedName = symptomName.trim();
    if (!trimmedName) {
      errors.symptomName = 'Please select or enter a symptom name.';
    } else if (trimmedName.length > 100) {
      errors.symptomName = 'Symptom name must be 100 characters or fewer.';
    }

    if (!date) {
      errors.date = 'Please select a date.';
    }

    if (!time || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      errors.time = 'Please enter a valid time.';
    }

    if (notes.trim().length > 1000) {
      errors.notes = 'Notes must be 1000 characters or fewer.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      symptomName: trimmedName,
      category,
      severity,
      date,
      time,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[var(--border-primary)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              {initial ? 'Edit Symptom Entry' : 'Log New Symptom'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Record how you are feeling to track patterns over time.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close symptom modal"
            className="rounded-xl px-3 py-2 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Category */}
          <div>
            <label className={labelClass}>Category *</label>
            <div className="flex flex-wrap gap-2">
              {SYMPTOM_CATEGORY_OPTIONS.map((option) => {
                const active = category === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleCategoryChange(option.value)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-[var(--border-primary)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-emerald-400'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preset or Custom Symptom */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--text-secondary)]">
                Symptom *
              </label>
              {selectedCategoryMeta.presets.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !useCustomSymptom;
                    setUseCustomSymptom(next);
                    if (!next && selectedCategoryMeta.presets.length > 0) {
                      setSymptomName(selectedCategoryMeta.presets[0]);
                    } else if (next) {
                      setSymptomName('');
                    }
                  }}
                  className="text-[11px] font-bold text-emerald-600 hover:underline dark:text-emerald-400 cursor-pointer"
                >
                  {useCustomSymptom ? 'Choose from common list' : '+ Enter custom symptom'}
                </button>
              )}
            </div>

            {selectedCategoryMeta.presets.length > 0 && !useCustomSymptom ? (
              <div className="flex flex-wrap gap-2">
                {selectedCategoryMeta.presets.map((preset) => {
                  const selected =
                    symptomName.toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setSymptomName(preset);
                        setFieldErrors((prev) => ({ ...prev, symptomName: '' }));
                      }}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        selected
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[var(--border-primary)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-emerald-400'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                type="text"
                value={symptomName}
                onChange={(event) => {
                  setSymptomName(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, symptomName: '' }));
                }}
                maxLength={100}
                placeholder="e.g. Pelvic pressure, leg cramps, blurred vision..."
                className={inputClass}
              />
            )}

            {fieldErrors.symptomName && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.symptomName}</p>
            )}
          </div>

          {/* Severity */}
          <div>
            <label className={labelClass}>Severity Level *</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SEVERITY_OPTIONS.map((option) => {
                const selected = severity === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSeverity(option.value)}
                    aria-pressed={selected}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                      selected
                        ? `${option.badge} ring-2 ring-emerald-500/20`
                        : 'border-[var(--border-primary)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${option.dot}`} />
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Date *</label>
              <input
                type="date"
                value={date}
                max={todayDateKey()}
                onChange={(event) => {
                  setDate(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, date: '' }));
                }}
                className={inputClass}
              />
              {fieldErrors.date && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.date}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Time *</label>
              <input
                type="time"
                value={time}
                onChange={(event) => {
                  setTime(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, time: '' }));
                }}
                className={inputClass}
              />
              {fieldErrors.time && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.time}</p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                setFieldErrors((prev) => ({ ...prev, notes: '' }));
              }}
              rows={3}
              maxLength={1000}
              placeholder="Add triggers, duration, relief measures, or details for your doctor..."
              className={`${inputClass} resize-none`}
            />
            <div className="mt-1 flex justify-between text-[10px] text-[var(--text-muted)]">
              <span className="text-rose-600">{fieldErrors.notes ?? ''}</span>
              <span>{notes.length}/1000</span>
            </div>
          </div>

          {/* Pregnancy Urgent-Care Warning */}
          {safetyCheck.isUrgentWarning && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <p className="font-bold">⚠️ Urgent Care Notice</p>
              <p className="mt-1">{safetyCheck.message}</p>
            </div>
          )}

          {serverError && (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
            >
              {serverError}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-primary)] bg-[var(--bg-card)] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {saving
              ? 'Saving...'
              : initial
                ? 'Save Changes'
                : 'Log Symptom'}
          </button>
        </div>
      </form>
    </div>
  );
};
