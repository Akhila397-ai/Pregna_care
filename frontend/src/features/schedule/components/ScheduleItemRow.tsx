
import React from 'react';
import type { ScheduleItem } from '../types/schedule.types';
import { categoryMeta, formatTime } from '../utils/schedule.utils';

interface ScheduleItemRowProps {
  item: ScheduleItem;
  onToggle: (id: string) => void;
  onEdit: (item: ScheduleItem) => void;
  onDelete: (id: string) => void;
}

export const ScheduleItemRow: React.FC<ScheduleItemRowProps> = ({
  item,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const meta = categoryMeta(item.category);

  const reminderEnabled = item.reminder?.enabled === true;
  const reminderTime = item.reminder?.reminderTime;

  const recurrenceFrequency = item.recurrence?.frequency;
  const recurrenceLabel =
    recurrenceFrequency === 'daily'
      ? 'Repeats daily'
      : recurrenceFrequency === 'weekly'
        ? 'Repeats weekly'
        : null;

  const sourceLabel =
    item.source === 'template'
      ? 'Suggested'
      : item.source === 'doctor'
        ? 'Doctor assigned'
        : null;

  return (
    <li
      className={`flex items-start gap-3 rounded-2xl border p-4 transition-all duration-200 ${
        item.isCompleted
          ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/10'
          : 'border-[var(--border-primary)] bg-[var(--bg-card)] hover:shadow-sm'
      }`}
    >
      {/* Completion button */}
      <button
        type="button"
        onClick={() => onToggle(item.id)}
        aria-label={
          item.isCompleted ? 'Mark as not done' : 'Mark as done'
        }
        aria-pressed={item.isCompleted}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          item.isCompleted
            ? 'border-emerald-600 bg-emerald-600 text-white'
            : 'border-[var(--border-primary)] text-transparent hover:border-emerald-500'
        }`}
      >
        <svg
          className="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={3}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
      </button>

      {/* Task information */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={`text-sm font-bold ${
              item.isCompleted
                ? 'text-[var(--text-muted)] line-through'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {item.title}
          </p>

          {item.isCompleted && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              Completed
            </span>
          )}
        </div>

        {/* Category and time */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--text-secondary)]">
            {formatTime(item.time)}
          </span>

          <span
            className={`rounded-full px-2 py-0.5 font-bold ${meta.badge}`}
          >
            {meta.label}
          </span>

          {sourceLabel && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              {sourceLabel}
            </span>
          )}
        </div>

        {/* Reminder */}
        {reminderEnabled && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
            <span aria-hidden="true">🔔</span>
            <span>
              Reminder
              {reminderTime ? ` · ${formatTime(reminderTime)}` : ' enabled'}
            </span>
          </div>
        )}

        {/* Recurrence */}
        {recurrenceLabel && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <span aria-hidden="true">↻</span>
            <span>{recurrenceLabel}</span>
          </div>
        )}

        {/* Notes */}
        {item.notes && (
          <p className="break-words text-xs leading-relaxed text-[var(--text-secondary)]">
            {item.notes}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`Edit ${item.title}`}
          className="rounded-lg px-2 py-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--bg-muted)]"
        >
          Edit
        </button>

        <button
          type="button"
          onClick={() => onDelete(item.id)}
          aria-label={`Delete ${item.title}`}
          className="rounded-lg px-2 py-1.5 text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/30"
        >
          Delete
        </button>
      </div>
    </li>
  );
};
