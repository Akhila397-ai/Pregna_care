export type TestType =
  | 'blood_test'
  | 'urine_test'
  | 'ultrasound_scan'
  | 'nt_scan'
  | 'anomaly_scan'
  | 'growth_scan'
  | 'gtt'
  | 'genetic_screening'
  | 'thyroid_test'
  | 'other';

export type TestStatus =
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'results_available';

export type TestSortOrder = 'newest' | 'oldest';
export type TestBucket = 'upcoming' | 'completed' | 'all';

export interface TestReportInfo {
  fileName: string;
  originalFileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileSize: number;
  uploadedAt: string;
}

export interface TestReminderInfo {
  enabled: boolean;
  reminderTime?: string;
}

export interface TestRecord {
  id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  appointmentId?: string;
  scheduleItemId?: string;
  testName: string;
  testType: TestType;
  testDate: string;
  testTime?: string;
  hospitalName: string;
  description?: string;
  instructions?: string;
  resultsSummary?: string;
  status: TestStatus;
  hasResults: boolean;
  hasReport: boolean;
  report: TestReportInfo | null;
  reminder: TestReminderInfo;
  notes?: string;
  source: 'doctor';
  createdAt: string;
  updatedAt: string;
}

export interface CreateTestPayload {
  patientId: string;
  appointmentId?: string;
  testName: string;
  testType: TestType;
  testDate: string;
  testTime?: string;
  hospitalName: string;
  description?: string;
  instructions?: string;
  resultsSummary?: string;
  status?: TestStatus;
  reminder?: TestReminderInfo;
  notes?: string;
}

export interface UpdateTestPayload {
  testName?: string;
  testType?: TestType;
  testDate?: string;
  testTime?: string | null;
  hospitalName?: string;
  description?: string | null;
  instructions?: string | null;
  resultsSummary?: string | null;
  status?: TestStatus;
  reminder?: TestReminderInfo;
  notes?: string | null;
}

export interface UpdateTestStatusPayload {
  status: TestStatus;
  resultsSummary?: string | null;
  notes?: string | null;
}

export interface TestFilterParams {
  page: number;
  limit: number;
  patientId?: string;
  testType?: TestType | '';
  status?: TestStatus | '';
  startDate?: string;
  endDate?: string;
  bucket: TestBucket;
  sort: TestSortOrder;
}

export interface TestPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface TestSummaryCounts {
  total: number;
  upcoming: number;
  completed: number;
  resultsAvailable: number;
  cancelled: number;
}

export interface PaginatedTestsResponse {
  items: TestRecord[];
  pagination: TestPagination;
  summary: TestSummaryCounts;
}

export interface AssignedPatientSummary {
  id: string;
  name: string;
  email?: string;
  pregnancyWeek?: number;
  relationshipType: 'primary' | 'appointment' | 'both';
}

export interface AdminTestMonitorItem {
  id: string;
  testType: TestType;
  testDate: string;
  hospitalName: string;
  status: TestStatus;
  hasReport: boolean;
  hasResults: boolean;
  createdAt: string;
}

export interface AdminTestOverview {
  summary: TestSummaryCounts;
  byType: Array<{ testType: TestType; count: number }>;
  recentRecords: AdminTestMonitorItem[];
}
