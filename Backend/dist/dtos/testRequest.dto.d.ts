import { TestRequestCategory, TestRequestPriority, TestRequestReviewStatus, TestRequestStatus } from "../models/testRequest.model.js";
import { MedicalRecordMimeType } from "../models/medicalRecord.model.js";
export type TestRequestSortOrder = "newest" | "oldest";
export interface TestRequestSubmittedReportDTO {
    medicalRecordId?: string;
    fileName: string;
    originalFileName: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    reportDate: string;
    uploadedAt: string;
    patientNotes?: string;
}
export interface TestRequestReviewDTO {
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
export interface TestRequestReviewHistoryItemDTO extends TestRequestReviewDTO {
    medicalRecordIds?: string[];
}
export interface TestRequestDTO {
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
    submittedReport?: TestRequestSubmittedReportDTO | null;
    submittedReports?: TestRequestSubmittedReportDTO[];
    review?: TestRequestReviewDTO | null;
    reviewHistory?: TestRequestReviewHistoryItemDTO[];
    cancelReason?: string;
    cancelledAt?: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface ReviewTestRequestDTO {
    action: "mark_reviewed" | "request_additional_info";
    clinicalObservations?: string;
    findings?: string;
    recommendations?: string;
    additionalInstructions?: string;
    additionalInfoMessage?: string;
    additionalTestsRequired?: boolean;
    followUpRecommended?: boolean;
    sharedWithPatient?: boolean;
}
export interface CreateTestRequestItemDTO {
    testName: string;
    category: TestRequestCategory;
    priority?: TestRequestPriority;
    fastingRequired?: boolean;
    instructions?: string;
    requestedDate: string;
    dueDate?: string;
    notes?: string;
}
export interface CreateTestRequestOrderDTO {
    patientId: string;
    idempotencyKey?: string;
    items: CreateTestRequestItemDTO[];
}
export interface CancelTestRequestDTO {
    cancelReason?: string;
}
export interface SubmitTestRequestReportDTO {
    reportDate: string;
    patientNotes?: string;
}
export interface TestRequestFilterQueryDTO {
    page: number;
    limit: number;
    patientId?: string;
    category?: TestRequestCategory;
    priority?: TestRequestPriority;
    status?: TestRequestStatus;
    sort: TestRequestSortOrder;
}
export interface TestRequestSummaryCountsDTO {
    total: number;
    requested: number;
    reportSubmitted: number;
    additionalInfoRequired: number;
    reviewed: number;
    urgent: number;
    cancelled: number;
    scanRequests?: number;
}
export interface PaginatedTestRequestsDTO {
    items: TestRequestDTO[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
    summary: TestRequestSummaryCountsDTO;
}
export interface CreateTestRequestOrderResultDTO {
    orderGroupId: string;
    requests: TestRequestDTO[];
    notified: boolean;
    deduplicated: boolean;
}
//# sourceMappingURL=testRequest.dto.d.ts.map