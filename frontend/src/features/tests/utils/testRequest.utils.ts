import type {
  TestRequestCategory,
  TestRequestPriority,
  TestRequestStatus,
} from '../types/testRequest.types';

export const TEST_REQUEST_CATEGORY_OPTIONS: {
  value: TestRequestCategory;
  label: string;
}[] = [
  { value: 'blood_test', label: 'Blood Test' },
  { value: 'ultrasound_scan', label: 'Ultrasound / Scan' },
  { value: 'urine_test', label: 'Urine Test' },
  { value: 'other', label: 'Other Investigation' },
];

export const TEST_REQUEST_PRESETS: {
  name: string;
  category: TestRequestCategory;
  defaultFasting?: boolean;
  defaultInstructions?: string;
}[] = [
  { name: 'CBC', category: 'blood_test' },
  { name: 'Hemoglobin', category: 'blood_test' },
  { name: 'Blood Group and Rh', category: 'blood_test' },
  {
    name: 'Blood Glucose Screening',
    category: 'blood_test',
    defaultFasting: true,
    defaultInstructions: 'Overnight fasting of 8–10 hours recommended prior to sample collection.',
  },
  {
    name: 'Urine Routine',
    category: 'urine_test',
    defaultInstructions: 'Collect clean-catch midstream morning urine sample.',
  },
  {
    name: 'Urine Culture',
    category: 'urine_test',
    defaultInstructions: 'Collect sterile midstream urine specimen before starting antibiotics.',
  },
  {
    name: 'Dating Scan',
    category: 'ultrasound_scan',
    defaultInstructions: 'Drink 2–3 glasses of water 45 minutes prior if transabdominal scan.',
  },
  { name: 'NT Scan', category: 'ultrasound_scan' },
  { name: 'Anomaly Scan', category: 'ultrasound_scan' },
  { name: 'Growth Scan', category: 'ultrasound_scan' },
];

export const TEST_REQUEST_STATUS_META: Record<
  TestRequestStatus,
  { label: string; badge: string }
> = {
  REQUESTED: {
    label: 'Requested',
    badge:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900',
  },
  CANCELLED: {
    label: 'Cancelled',
    badge:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
  },
  AWAITING_REPORT: {
    label: 'Awaiting Report',
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  },
  REPORT_SUBMITTED: {
    label: 'Awaiting Review',
    badge:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900',
  },
  ADDITIONAL_INFO_REQUIRED: {
    label: 'Additional Info Required',
    badge:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900',
  },
  REVIEWED: {
    label: 'Reviewed',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  },
};

export const getRequestCategoryLabel = (category: TestRequestCategory): string =>
  TEST_REQUEST_CATEGORY_OPTIONS.find((c) => c.value === category)?.label ??
  'Other Investigation';

export const getRequestPriorityMeta = (
  priority: TestRequestPriority
): { label: string; badge: string } =>
  priority === 'urgent'
    ? {
        label: 'Urgent',
        badge:
          'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
      }
    : {
        label: 'Routine',
        badge:
          'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20',
      };

export const formatRequestDate = (dateStr?: string | null): string => {
  if (!dateStr) return 'Flexible';
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};
