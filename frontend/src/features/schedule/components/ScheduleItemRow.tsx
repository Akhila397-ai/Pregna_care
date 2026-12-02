import React from 'react';
import { ScheduleItem } from '../types/schedule.types';
import { categoryMeta, formatTime } from '../utils/schedule.utils';

interface ScheduleItemRowProps {
  item: ScheduleItem;
  onToggle: (id: string) => void;
  onEdit: (item: ScheduleItem) => void;
  onDelete: (id: string) => void;
}

export const ScheduleItemRow: React.FC<ScheduleItemRowProps> = ({ item, onToggle, onEdit, onDelete }) => {
  const meta = categoryMeta(item.category);

  return (
    <li className="flex items-start gap-3 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-4">
      <button
        type="button"
        onClick={() => onToggle(item.id)}
        aria-label={item.isCompleted ? 'Mark as not done' : 'Mark as done'}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition cursor-pointer ${
          item.isCompleted
            ? 'border-emerald-600 bg-emerald-600 text-white'
            : 'border-[var(--border-primary)] text-transparent hover:border-emerald-500'
        }`}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </button>

      <div className="min-w-0 flex-1 space-y-1">
        <p
          className={`text-sm font-bold ${
            item.isCompleted ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'
          }`}
        >
          {item.title}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--text-secondary)]">{formatTime(item.time)}</span>
          <span className={`rounded-full px-2 py-0.5 font-bold ${meta.badge}`}>{meta.label}</span>
        </div>
        {item.notes && <p className="text-xs text-[var(--text-secondary)]">{item.notes}</p>}
      </div>

      <div className="flex shrink-0 items-center gap-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => onEdit(item)}
          className="rounded-lg px-2 py-1 text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
        >
          Delete
        </button>
      </div>
    </li>
  );
};