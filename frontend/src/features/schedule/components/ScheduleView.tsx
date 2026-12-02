import React, { useEffect, useState } from 'react';
import { useSchedule } from '../hooks/useSchedule';
import { ScheduleFormValues, ScheduleItem } from '../types/schedule.types';
import { formatDateLabel, shiftDateKey, todayKey } from '../utils/schedule.utils';
import { ScheduleItemModal } from './ScheduleItemModal';
import { ScheduleItemRow } from './ScheduleItemRow';

export const ScheduleView: React.FC = () => {
  const { items, date, loading, saving, error, loadDay, changeDate, clearError, addItem, editItem, toggleItem, removeItem } =
    useSchedule();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);

  useEffect(() => {
    void loadDay(date);
  }, [date, loadDay]);

  const completed = items.filter((item) => item.isCompleted).length;
  const progress = items.length > 0 ? Math.round((completed / items.length) * 100) : 0;

  const openAdd = () => {
    clearError();
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (item: ScheduleItem) => {
    clearError();
    setEditing(item);
    setModalOpen(true);
  };

  const closeModal = () => {
    clearError();
    setModalOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (values: ScheduleFormValues) => {
    const title = values.title.trim();
    const notes = values.notes.trim();

    const ok = editing
      ? await editItem(editing.id, {
          title,
          category: values.category,
          time: values.time || null,
          notes: notes || null,
        })
      : await addItem({
          title,
          category: values.category,
          date,
          time: values.time || undefined,
          notes: notes || undefined,
        });

    if (ok) closeModal();
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this task?')) {
      void removeItem(id);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">Daily Schedule</h1>
        <button
          type="button"
          onClick={openAdd}
          className="rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
        >
          + Add task
        </button>
      </div>

      {/* Date navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => changeDate(shiftDateKey(date, -1))}
            aria-label="Previous day"
            className="rounded-xl px-3 py-2 text-sm font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => changeDate(shiftDateKey(date, 1))}
            aria-label="Next day"
            className="rounded-xl px-3 py-2 text-sm font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            ›
          </button>
        </div>
        <p className="text-sm font-bold text-[var(--text-primary)]">{formatDateLabel(date)}</p>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(event) => event.target.value && changeDate(event.target.value)}
            className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          />
          {date !== todayKey() && (
            <button
              type="button"
              onClick={() => changeDate(todayKey())}
              className="rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40 cursor-pointer"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Progress */}
      {items.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
            <span>
              {completed} of {items.length} done
            </span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {error && !modalOpen && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading your schedule...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-12 text-center space-y-2">
          <p className="text-sm font-bold text-[var(--text-primary)]">Nothing planned for this day</p>
          <p className="text-xs text-[var(--text-secondary)]">Add medications, meals, water reminders or exercise.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <ScheduleItemRow key={item.id} item={item} onToggle={toggleItem} onEdit={openEdit} onDelete={handleDelete} />
          ))}
        </ul>
      )}

      {modalOpen && (
        <ScheduleItemModal
          key={editing?.id ?? 'new'}
          initial={editing}
          saving={saving}
          error={error}
          onClose={closeModal}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
};