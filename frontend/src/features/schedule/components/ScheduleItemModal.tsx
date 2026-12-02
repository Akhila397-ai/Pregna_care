import React, { useState } from 'react';
import { ScheduleCategory, ScheduleFormValues, ScheduleItem } from '../types/schedule.types';
import { CATEGORY_OPTIONS } from '../utils/schedule.utils';

interface ScheduleItemModalProps {
  initial: ScheduleItem | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (values: ScheduleFormValues) => void;
}

const inputClass =
  'w-full rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-emerald-500';

export const ScheduleItemModal: React.FC<ScheduleItemModalProps> = ({ initial, saving, error, onClose, onSubmit }) => {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<ScheduleCategory>(initial?.category ?? 'medication');
  const [time, setTime] = useState(initial?.time ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [titleError, setTitleError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError('Title is required.');
      return;
    }
    onSubmit({ title, category, time, notes });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-[var(--bg-card)] border border-[var(--border-primary)] p-6 space-y-4 shadow-xl"
      >
        <h2 className="text-lg font-black text-[var(--text-primary)]">{initial ? 'Edit task' : 'Add task'}</h2>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--text-secondary)]">Title</label>
          <input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setTitleError(null);
            }}
            maxLength={100}
            placeholder="e.g. Take prenatal vitamin"
            className={inputClass}
            autoFocus
          />
          {titleError && <p className="text-xs text-rose-600">{titleError}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--text-secondary)]">Category</label>
            <select value={category} onChange={(event) => setCategory(event.target.value as ScheduleCategory)} className={inputClass}>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--text-secondary)]">Time (optional)</label>
            <input type="time" value={time} onChange={(event) => setTime(event.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--text-secondary)]">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
            rows={3}
            className={inputClass}
          />
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
};