import type { SymptomCategory, SymptomSeverity } from '../types/symptom.types';

export interface SymptomCategoryMeta {
  value: SymptomCategory;
  label: string;
  badge: string;
  presets: string[];
}

export const SYMPTOM_CATEGORY_OPTIONS: SymptomCategoryMeta[] = [
  {
    value: 'digestive',
    label: 'Digestive',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    presets: ['Nausea', 'Vomiting', 'Heartburn', 'Constipation'],
  },
  {
    value: 'physical',
    label: 'Physical',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
    presets: ['Back Pain', 'Headache', 'Fatigue', 'Swelling'],
  },
  {
    value: 'emotional',
    label: 'Emotional',
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300',
    presets: ['Anxiety', 'Mood Swings', 'Stress'],
  },
  {
    value: 'pregnancy_related',
    label: 'Pregnancy-related',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    presets: ['Breast Tenderness', 'Cramps', 'Dizziness'],
  },
  {
    value: 'other',
    label: 'Other',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    presets: [],
  },
];

export interface SeverityMeta {
  value: SymptomSeverity;
  label: string;
  score: number;
  badge: string;
  dot: string;
  barColor: string;
}

export const SEVERITY_OPTIONS: SeverityMeta[] = [
  {
    value: 'mild',
    label: 'Mild',
    score: 1,
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
    dot: 'bg-emerald-500',
    barColor: '#10b981',
  },
  {
    value: 'moderate',
    label: 'Moderate',
    score: 2,
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
    dot: 'bg-amber-500',
    barColor: '#f59e0b',
  },
  {
    value: 'severe',
    label: 'Severe',
    score: 3,
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900',
    dot: 'bg-orange-500',
    barColor: '#f97316',
  },
  {
    value: 'very_severe',
    label: 'Very Severe',
    score: 4,
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
    dot: 'bg-rose-500',
    barColor: '#e11d48',
  },
];

export const getCategoryMeta = (category: SymptomCategory): SymptomCategoryMeta =>
  SYMPTOM_CATEGORY_OPTIONS.find((item) => item.value === category) ??
  SYMPTOM_CATEGORY_OPTIONS[SYMPTOM_CATEGORY_OPTIONS.length - 1];

export const getSeverityMeta = (severity: SymptomSeverity): SeverityMeta =>
  SEVERITY_OPTIONS.find((item) => item.value === severity) ?? SEVERITY_OPTIONS[0];

const pad = (value: number): string => String(value).padStart(2, '0');

export const todayDateKey = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const currentTimeKey = (): string => {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

export const formatSymptomDate = (dateKey: string): string => {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day) return dateKey;
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatShortDate = (dateKey: string): string => {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day) return dateKey;
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

export const formatSymptomTime = (time: string): string => {
  const [hours, minutes] = time.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  const period = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${pad(minutes)} ${period}`;
};

const HIGH_CONCERN_KEYWORDS = [
  'bleeding',
  'spotting',
  'hemorrhage',
  'difficulty breathing',
  'shortness of breath',
  'trouble breathing',
  'chest pain',
  'blurred vision',
  'vision change',
  'fetal movement',
  'reduced movement',
  'fluid leak',
  'water broke',
  'seizure',
  'fainting',
];

const SEVERE_CONCERN_KEYWORDS = [
  'headache',
  'swelling',
  'edema',
  'abdominal pain',
  'stomach pain',
  'cramps',
  'cramping',
  'vomiting',
  'dizziness',
  'fever',
];

export const evaluateConcerningSymptom = (
  symptomName: string,
  severity: SymptomSeverity,
  notes?: string
): { isUrgentWarning: boolean; message?: string } => {
  const combined = `${symptomName} ${notes ?? ''}`.toLowerCase();
  const hasAlwaysUrgent = HIGH_CONCERN_KEYWORDS.some((kw) => combined.includes(kw));
  const hasSeverityConcern = SEVERE_CONCERN_KEYWORDS.some((kw) => combined.includes(kw));
  const isHighSeverity = severity === 'severe' || severity === 'very_severe';

  if (hasAlwaysUrgent || (isHighSeverity && hasSeverityConcern) || severity === 'very_severe') {
    return {
      isUrgentWarning: true,
      message:
        'If you are experiencing severe headache, significant swelling, severe abdominal pain, bleeding, or difficulty breathing, please contact your healthcare provider or seek emergency medical care immediately.',
    };
  }

  return { isUrgentWarning: false };
};
