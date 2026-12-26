import React, { useEffect, useState } from 'react';
import { confirmAction } from '@/shared/utils/confirmDialog';
import { notify } from '@/shared/utils/notify';
import { useSchedule } from '../hooks/useSchedule';
import { ScheduleCategory, ScheduleFormValues, ScheduleItem } from '../types/schedule.types';
import { CATEGORY_OPTIONS, formatDateLabel, shiftDateKey, todayKey, getWeekRange } from '../utils/schedule.utils';
import { ScheduleItemModal } from './ScheduleItemModal';
import { ScheduleItemRow } from './ScheduleItemRow';
import { ScheduleNotificationToggle } from './ScheduleNotificationToggle';

type CategoryFilter = ScheduleCategory | 'all';

const FILTER_OPTIONS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  ...CATEGORY_OPTIONS.map((option) => ({ value: option.value, label: option.label })),
];

export const ScheduleView: React.FC = () => {
  const { items, date, loading, saving, error, loadDay, loadRange, changeDate, clearError, addItem, editItem, toggleItem, removeItem } =
    useSchedule();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  useEffect(() => {
    void loadDay(date);
  }, [date, loadDay]);

  const completed = items.filter((item) => item.isCompleted).length;
  const progress = items.length > 0 ? Math.round((completed / items.length) * 100) : 0;
  const visibleItems = categoryFilter === 'all' ? items : items.filter((item) => item.category === categoryFilter);
  const activeFilterLabel = FILTER_OPTIONS.find((option) => option.value === categoryFilter)?.label ?? 'All';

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
  const reminder = values.reminderEnabled
    ? {
        enabled: true,
        reminderTime: values.reminderTime,
      }
    : {
        enabled: false,
      };

  const recurrence = {
    frequency: values.recurrence,
    ...(values.recurrence !== 'none' &&
    values.recurrenceEndDate
      ? { endDate: values.recurrenceEndDate }
      : {}),
  };

  const payload = {
    title: values.title.trim(),
    category: values.category,
    date: values.date,
    time: values.time || undefined,
    notes: values.notes.trim() || undefined,
    reminder,
    recurrence,
  };

  const ok = editing
    ? await editItem(editing.id, {
        ...payload,
        time: values.time || null,
        notes: values.notes.trim() || null,
      })
    : await addItem(payload);

  if (ok) {
    notify.success(editing ? 'Task updated.' : 'Task added to your schedule.');
    closeModal();
    void loadDay(date);

    const { startDate, endDate } = getWeekRange(date);

    void loadRange({ startDate, endDate });
  }
};

  const handleDelete = async (id: string) => {
    const confirmed = await confirmAction({
      title: 'Delete this task?',
      text: 'This scheduled task and any linked reminders will be removed.',
      confirmText: 'Delete Task',
      variant: 'danger',
    });
    if (!confirmed) return;
    const ok = await removeItem(id);
    if (ok) {
      notify.success('Task deleted.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 py-4">
      <ScheduleNotificationToggle/>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">My Pregnancy Planner</h1>
          <p className="text-sm text-[var(--text-secondary)]">Your personalized companion for everyday pregnancy care.</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="shrink-0 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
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

      {/* Category filter */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter tasks by category">
        {FILTER_OPTIONS.map((option) => {
          const active = categoryFilter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setCategoryFilter(option.value)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-emerald-400'
              }`}
            >
              {option.label}
            </button>
          );
        })}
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
        <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading your planner...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-12 text-center space-y-2">
          <p className="text-sm font-bold text-[var(--text-primary)]">Nothing planned for this day</p>
          <p className="text-xs text-[var(--text-secondary)]">
            Add medication times, nutrition goals, water intake, appointments or gentle exercise.
          </p>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-primary)] py-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">No {activeFilterLabel.toLowerCase()} tasks on this day.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleItems.map((item) => (
            <ScheduleItemRow key={item.id} item={item} onToggle={toggleItem} onEdit={openEdit} onDelete={handleDelete} />
          ))}
        </ul>
      )}

      {modalOpen && (
        <ScheduleItemModal
          key={editing?.id ?? 'new'}
          initial={editing}
          selectedDate={date}
          saving={saving}
          error={error}
          onClose={closeModal}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
};