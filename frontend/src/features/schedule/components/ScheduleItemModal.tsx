
import React, { useId, useState } from 'react';

import type {
  ScheduleCategory,
  ScheduleFormValues,
  ScheduleItem,
  RecurrenceFrequency,
} from '../types/schedule.types';

import { CATEGORY_OPTIONS } from '../utils/schedule.utils';

interface ScheduleItemModalProps {
  initial: ScheduleItem | null;
  selectedDate: string;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (values: ScheduleFormValues) => void;
}

const inputClass =
  'w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10';

const labelClass =
  'block text-xs font-bold text-[var(--text-secondary)] mb-1.5';

export const ScheduleItemModal: React.FC<ScheduleItemModalProps> = ({
  initial,
  selectedDate,
  saving,
  error,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState(initial?.title ?? '');

  const [category, setCategory] = useState<ScheduleCategory>(
    initial?.category ?? 'medication'
  );

  const [date, setDate] = useState(
    initial?.date ?? selectedDate
  );

  const [time, setTime] = useState(initial?.time ?? '');

  const [notes, setNotes] = useState(initial?.notes ?? '');

  const [reminderEnabled, setReminderEnabled] = useState(
    initial?.reminder?.enabled ?? false
  );

  const [reminderTime, setReminderTime] = useState(
    initial?.reminder?.reminderTime ?? ''
  );

  const [recurrence, setRecurrence] = useState<RecurrenceFrequency>(
    initial?.recurrence?.frequency ?? 'none'
  );

  const [recurrenceEndDate, setRecurrenceEndDate] = useState(
    initial?.recurrence?.endDate ?? ''
  );

  const reminderHeadingId = useId();
  const reminderDescId = useId();

  const [titleError, setTitleError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    setTitleError(null);
    setFormError(null);

    if (!title.trim()) {
      setTitleError('Task title is required.');
      return;
    }

    if (!date) {
      setFormError('Please select a task date.');
      return;
    }

    if (reminderEnabled && !reminderTime) {
      setFormError('Please select a reminder time.');
      return;
    }

    if (recurrence !== 'none' && recurrenceEndDate) {
      if (recurrenceEndDate < date) {
        setFormError(
          'Repeat end date cannot be before the task date.'
        );
        return;
      }
    }

    if (recurrence === 'none' && recurrenceEndDate) {
      setFormError(
        'Please select a repeat frequency for the end date.'
      );
      return;
    }

    onSubmit({
      title: title.trim(),
      category,
      date,
      time,
      notes,
      reminderEnabled,
      reminderTime,
      recurrence,
      recurrenceEndDate,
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
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-primary)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              {initial ? 'Edit task' : 'Create a task'}
            </h2>

            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Organize your daily pregnancy care routine.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl px-3 py-2 text-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
          >
            ×
          </button>
        </div>

        {/* Form body */}
        <div className="space-y-5 overflow-y-auto p-5 sm:p-6">

          {/* Task title */}
          <div>
            <label className={labelClass}>
              Task title *
            </label>

            <input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setTitleError(null);
              }}
              maxLength={100}
              placeholder="e.g. Take prescribed supplements"
              className={inputClass}
              autoFocus
            />

            {titleError && (
              <p className="mt-1 text-xs text-rose-600">
                {titleError}
              </p>
            )}
          </div>

          {/* Category */}
          <div>
            <label className={labelClass}>
              Category *
            </label>

            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as ScheduleCategory)
              }
              className={inputClass}
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date and time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                Task date *
              </label>

              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Task time (optional)
              </label>

              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>
              Notes (optional)
            </label>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Add any additional details..."
              className={`${inputClass} resize-none`}
            />

            <p className="mt-1 text-right text-[10px] text-[var(--text-muted)]">
              {notes.length}/500
            </p>
          </div>

          {/* Reminder */}
          <section className="space-y-3 rounded-2xl border border-[var(--border-primary)] p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h3
                  id={reminderHeadingId}
                  className="text-sm font-bold text-[var(--text-primary)]"
                >
                  Reminder
                </h3>

                <p
                  id={reminderDescId}
                  className="mt-0.5 text-xs text-[var(--text-secondary)]"
                >
                  Configure a notification for this task.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={reminderEnabled}
                aria-labelledby={reminderHeadingId}
                aria-describedby={reminderDescId}
                onClick={() =>
                  setReminderEnabled((previous) => !previous)
                }
                className={`inline-flex h-6 w-11 shrink-0 cursor-pointer items-center overflow-hidden rounded-full p-0.5 transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)] ${
                  reminderEnabled
                    ? 'bg-emerald-600'
                    : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                    reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {reminderEnabled && (
              <div>
                <label className={labelClass}>
                  Remind me at *
                </label>

                <input
                  type="time"
                  value={reminderTime}
                  onChange={(event) =>
                    setReminderTime(event.target.value)
                  }
                  className={inputClass}
                />
              </div>
            )}
          </section>

          {/* Recurrence */}
          <section className="space-y-3 rounded-2xl border border-[var(--border-primary)] p-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Repeat task
              </h3>

              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Choose how often this task should repeat.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                ['none', 'daily', 'weekly'] as RecurrenceFrequency[]
              ).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRecurrence(value)}
                  className={`rounded-xl border px-2 py-2.5 text-xs font-bold capitalize transition ${
                    recurrence === value
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  {value === 'none' ? 'No repeat' : value}
                </button>
              ))}
            </div>

            {recurrence !== 'none' && (
              <div>
                <label className={labelClass}>
                  Repeat until (optional)
                </label>

                <input
                  type="date"
                  min={date}
                  value={recurrenceEndDate}
                  onChange={(event) =>
                    setRecurrenceEndDate(event.target.value)
                  }
                  className={inputClass}
                />

                <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                  Leave empty if no end date is specified.
                </p>
              </div>
            )}
          </section>

          {formError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {formError}
            </p>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-[var(--border-primary)] bg-[var(--bg-card)] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : initial
                ? 'Save changes'
                : 'Create task'}
          </button>
        </div>
      </form>
    </div>
  );
};
