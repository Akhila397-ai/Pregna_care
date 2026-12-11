import type { TestStatus, TestType } from '../types/testRecord.types';

export const TEST_TYPE_OPTIONS: { value: TestType; label: string }[] = [
  { value: 'blood_test', label: 'Blood Test' },
  { value: 'urine_test', label: 'Urine Test' },
  { value: 'ultrasound_scan', label: 'Ultrasound Scan' },
  { value: 'nt_scan', label: 'NT Scan' },
  { value: 'anomaly_scan', label: 'Anomaly Scan' },
  { value: 'growth_scan', label: 'Growth Scan' },
  { value: 'gtt', label: 'Glucose Tolerance Test (GTT)' },
  { value: 'genetic_screening', label: 'Genetic Screening' },
  { value: 'thyroid_test', label: 'Thyroid Test' },
  { value: 'other', label: 'Other' },
];

export const TEST_STATUS_OPTIONS: {
  value: TestStatus;
  label: string;
  badge: string;
}[] = [
  {
    value: 'scheduled',
    label: 'Scheduled',
    badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900',
  },
  {
    value: 'completed',
    label: 'Completed',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  },
  {
    value: 'results_available',
    label: 'Results Available',
    badge: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900',
  },
  {
    value: 'cancelled',
    label: 'Cancelled',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
  },
];

export const getTestTypeLabel = (type: TestType): string =>
  TEST_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? 'Other';

export const getTestStatusMeta = (status: TestStatus) =>
  TEST_STATUS_OPTIONS.find((item) => item.value === status) ??
  TEST_STATUS_OPTIONS[0];

export const formatTestDate = (dateStr: string): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatTestTime = (time?: string): string => {
  if (!time) return 'Flexible / Any time';
  const [hours, minutes] = time.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  const period = hours >= 12 ? 'PM' : 'AM';
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${hours % 12 || 12}:${pad(minutes)} ${period}`;
};

export const formatReportSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
};

export const todayDateKey = (): string => {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const validateReportFileClient = (file: File | null): string | null => {
  if (!file || file.size === 0) {
    return 'Please select a valid PDF, JPG, JPEG, or PNG report file.';
  }
  const allowed = new Set([
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
  ]);
  if (!allowed.has(file.type.toLowerCase())) {
    return 'Unsupported file format. Only PDF, JPG, JPEG, and PNG files are allowed.';
  }
  if (file.size > 10 * 1024 * 1024) {
    return 'File is too large. Maximum allowed size is 10 MB.';
  }
  return null;
};
