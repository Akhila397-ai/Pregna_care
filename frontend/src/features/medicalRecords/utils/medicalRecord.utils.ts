import type {
  MedicalRecord,
  MedicalRecordCategory,
  MedicalRecordMimeType,
} from '../types/medicalRecord.types';

export interface MedicalRecordCategoryMeta {
  value: MedicalRecordCategory;
  label: string;
  shortLabel: string;
  badge: string;
}

export const MEDICAL_RECORD_CATEGORY_OPTIONS: MedicalRecordCategoryMeta[] = [
  {
    value: 'ultrasound',
    label: 'Ultrasound Reports',
    shortLabel: 'Ultrasound',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
  },
  {
    value: 'blood_test',
    label: 'Blood Test Reports',
    shortLabel: 'Blood Tests',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
  },
  {
    value: 'prescription',
    label: 'Prescriptions',
    shortLabel: 'Prescriptions',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  {
    value: 'lab_report',
    label: 'Laboratory Reports',
    shortLabel: 'Laboratory Reports',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  },
  {
    value: 'consultation',
    label: 'Doctor Consultation Reports',
    shortLabel: 'Consultations',
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300',
  },
  {
    value: 'scan',
    label: 'Scan Reports',
    shortLabel: 'Scan Reports',
    badge: 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300',
  },
  {
    value: 'other',
    label: 'Other Medical Documents',
    shortLabel: 'Others',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
];

export const MAX_MEDICAL_RECORD_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_CLIENT_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

export const validateClientMedicalFile = (file: File | null): string | null => {
  if (!file || file.size === 0) {
    return 'Please select a valid non-empty file (PDF, JPG, JPEG, or PNG).';
  }
  if (!ALLOWED_CLIENT_MIMES.has(file.type.toLowerCase())) {
    return 'Unsupported file format. Only PDF, JPG, JPEG, and PNG files are allowed.';
  }
  if (file.size > MAX_MEDICAL_RECORD_SIZE_BYTES) {
    return 'File is too large. Maximum allowed size is 10 MB.';
  }
  return null;
};

export const getCategoryMeta = (
  category: MedicalRecordCategory
): MedicalRecordCategoryMeta =>
  MEDICAL_RECORD_CATEGORY_OPTIONS.find((item) => item.value === category) ??
  MEDICAL_RECORD_CATEGORY_OPTIONS[MEDICAL_RECORD_CATEGORY_OPTIONS.length - 1];

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
};

export const formatFileTypeLabel = (mimeType: MedicalRecordMimeType): string => {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType === 'image/png') return 'PNG';
  return 'JPG';
};

export const todayDateKey = (): string => {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const formatDocumentDate = (dateStr: string): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatUploadDate = (isoStr: string): string =>
  new Date(isoStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export interface GroupedMedicalRecords {
  key: string;
  label: string;
  items: MedicalRecord[];
}

export const groupRecordsByMonthYear = (
  records: MedicalRecord[]
): GroupedMedicalRecords[] => {
  const groups: GroupedMedicalRecords[] = [];
  const map = new Map<string, GroupedMedicalRecords>();

  for (const record of records) {
    const [y, m] = record.documentDate.split('-').map(Number);
    const key = y && m ? `${y}-${String(m).padStart(2, '0')}` : 'unknown';
    const label =
      y && m
        ? new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
            month: 'long',
            year: 'numeric',
          })
        : 'Other';

    let group = map.get(key);
    if (!group) {
      group = { key, label, items: [] };
      map.set(key, group);
      groups.push(group);
    }
    group.items.push(record);
  }

  return groups;
};
