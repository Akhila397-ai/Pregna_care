import { ScheduleCategory } from '../types/schedule.types';

const pad = (value: number): string => String(value).padStart(2, '0');

export const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayKey = (): string => toDateKey(new Date());

const parseKey = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const shiftDateKey = (key: string, days: number): string => {
  const date = parseKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};

export const formatDateLabel = (key: string): string =>
  parseKey(key).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

export const formatTime = (time?: string): string => {
  if (!time) return 'Anytime';
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${pad(minutes)} ${period}`;
};

export const CATEGORY_OPTIONS: { value: ScheduleCategory; label: string; badge: string }[] = [
  { value: 'medication', label: 'Medication', badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' },
  { value: 'meal', label: 'Meal', badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' },
  { value: 'water', label: 'Water', badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300' },
  { value: 'exercise', label: 'Exercise', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
  { value: 'appointment', label: 'Appointment', badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300' },
  { value: 'other', label: 'Other', badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
];

export const categoryMeta = (category: ScheduleCategory) =>
  CATEGORY_OPTIONS.find((option) => option.value === category) ?? CATEGORY_OPTIONS[CATEGORY_OPTIONS.length - 1];