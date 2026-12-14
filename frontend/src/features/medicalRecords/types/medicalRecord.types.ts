export type MedicalRecordCategory =
  | 'ultrasound'
  | 'blood_test'
  | 'prescription'
  | 'lab_report'
  | 'consultation'
  | 'scan'
  | 'other';

export type MedicalRecordMimeType =
  | 'application/pdf'
  | 'image/jpeg'
  | 'image/png';

export type MedicalRecordSortOrder =
  | 'newest'
  | 'oldest'
  | 'upload_newest'
  | 'upload_oldest';

export interface MedicalRecord {
  id: string;
  testRequestId?: string;
  source?: 'test_request' | 'patient_independent';
  title: string;
  category: MedicalRecordCategory;
  description?: string;
  documentDate: string;
  uploadDate: string;
  fileName: string;
  originalFileName: string;
  mimeType: MedicalRecordMimeType;
  fileSize: number;
  createdAt: string;
  updatedAt: string;
}

export interface MedicalRecordPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface MedicalRecordSummary {
  totalDocuments: number;
  ultrasoundCount: number;
  bloodTestCount: number;
  recentUploadsCount: number;
}

export interface PaginatedMedicalRecordsResponse {
  items: MedicalRecord[];
  pagination: MedicalRecordPagination;
  summary: MedicalRecordSummary;
}

export interface MedicalRecordFilterParams {
  page: number;
  limit: number;
  category?: MedicalRecordCategory | '';
  startDate?: string;
  endDate?: string;
  search?: string;
  sort: MedicalRecordSortOrder;
}

export interface UploadMedicalRecordPayload {
  title: string;
  category: MedicalRecordCategory;
  documentDate: string;
  description?: string;
  file: File;
}
