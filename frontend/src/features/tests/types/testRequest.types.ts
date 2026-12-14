export type TestRequestCategory =
  | 'blood_test'
  | 'ultrasound_scan'
  | 'urine_test'
  | 'other';

export type TestRequestPriority = 'routine' | 'urgent';

export type TestRequestStatus =
  | 'REQUESTED'
  | 'CANCELLED'
  | 'AWAITING_REPORT'
  | 'REPORT_SUBMITTED'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'REVIEWED';

export type TestRequestReviewStatus =
  | 'reviewed'
  | 'additional_info_required';

export interface TestRequestReview {
  reviewStatus: TestRequestReviewStatus;
  clinicalObservations?: string;
  findings?: string;
  recommendations?: string;
  additionalInstructions?: string;
  additionalInfoMessage?: string;
  additionalTestsRequired: boolean;
  followUpRecommended: boolean;
  sharedWithPatient: boolean;
  sharedAt?: string | null;
  reviewedBy: string;
  reviewedAt: string;
}

export interface TestRequestReviewHistoryItem extends TestRequestReview {
  medicalRecordIds?: string[];
}

export interface TestRequestSubmittedReport {
  medicalRecordId?: string;
  fileName: string;
  originalFileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileSize: number;
  reportDate: string;
  uploadedAt: string;
  patientNotes?: string;
}

export interface TestRequest {
  id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  primaryDoctorRelationshipId: string;
  createdBy: string;
  orderGroupId: string;
  testName: string;
  category: TestRequestCategory;
  priority: TestRequestPriority;
  fastingRequired: boolean;
  instructions?: string;
  requestedDate: string;
  dueDate?: string | null;
  notes?: string;
  status: TestRequestStatus;
  medicalRecordId?: string;
  medicalRecordIds?: string[];
  submittedReport?: TestRequestSubmittedReport | null;
  submittedReports?: TestRequestSubmittedReport[];
  review?: TestRequestReview | null;
  reviewHistory?: TestRequestReviewHistoryItem[];
  cancelReason?: string;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubmitTestRequestReportPayload {
  reportDate: string;
  patientNotes?: string;
  files: File[];
}

export interface CreateTestRequestItemPayload {
  testName: string;
  category: TestRequestCategory;
  priority: TestRequestPriority;
  fastingRequired: boolean;
  instructions?: string;
  requestedDate: string;
  dueDate?: string;
  notes?: string;
}

export interface CreateTestRequestOrderPayload {
  patientId: string;
  idempotencyKey?: string;
  items: CreateTestRequestItemPayload[];
}

export interface ReviewTestRequestPayload {
  action: 'mark_reviewed' | 'request_additional_info';
  clinicalObservations?: string;
  findings?: string;
  recommendations?: string;
  additionalInstructions?: string;
  additionalInfoMessage?: string;
  additionalTestsRequired?: boolean;
  followUpRecommended?: boolean;
  sharedWithPatient?: boolean;
}

export interface TestRequestSummaryCounts {
  total: number;
  requested: number;
  reportSubmitted: number;
  additionalInfoRequired: number;
  reviewed: number;
  urgent: number;
  cancelled: number;
}

export interface PaginatedTestRequestsResponse {
  items: TestRequest[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  summary: TestRequestSummaryCounts;
}

export interface CreateTestRequestOrderResponse {
  orderGroupId: string;
  requests: TestRequest[];
  notified: boolean;
  deduplicated: boolean;
}
