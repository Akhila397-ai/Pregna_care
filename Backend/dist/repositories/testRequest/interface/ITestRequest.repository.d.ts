import { ITestRequestDocument, ITestRequestReviewData, ITestRequestReviewHistoryEntry, ITestRequestSubmittedReport, TestRequestCategory, TestRequestPriority, TestRequestStatus } from "../../../models/testRequest.model.js";
import { TestRequestSortOrder, TestRequestSummaryCountsDTO } from "../../../dtos/testRequest.dto.js";
import type { AdminTestRequestReportFilter } from "../../../dtos/admin.dto.js";
export interface CreateTestRequestRepoData {
    patientId: string;
    doctorId: string;
    primaryDoctorRelationshipId: string;
    createdBy: string;
    orderGroupId: string;
    idempotencyKey?: string;
    testName: string;
    normalizedTestName: string;
    category: TestRequestCategory;
    priority: TestRequestPriority;
    fastingRequired: boolean;
    instructions?: string;
    requestedDate: Date;
    dueDate?: Date | null;
    notes?: string;
    status: TestRequestStatus;
}
export interface TestRequestPaginatedFilter {
    page: number;
    limit: number;
    patientId?: string;
    doctorId?: string;
    category?: TestRequestCategory;
    priority?: TestRequestPriority;
    status?: TestRequestStatus;
    sort: TestRequestSortOrder;
}
export interface AdminTestRequestPaginatedFilter {
    page: number;
    limit: number;
    search?: string;
    status?: TestRequestStatus;
    reportStatus?: AdminTestRequestReportFilter;
    sort: TestRequestSortOrder;
}
export interface MarkReportSubmittedRepoData {
    medicalRecordId: string;
    medicalRecordIds: string[];
    submittedReport: ITestRequestSubmittedReport;
    submittedReports: ITestRequestSubmittedReport[];
    appendToExisting?: boolean;
}
export interface ReviewTestRequestRepoData {
    status: "REVIEWED" | "ADDITIONAL_INFO_REQUIRED";
    review: ITestRequestReviewData;
    historyEntry: ITestRequestReviewHistoryEntry;
}
export interface ITestRequestRepository {
    createMany(data: CreateTestRequestRepoData[]): Promise<ITestRequestDocument[]>;
    findById(requestId: string): Promise<ITestRequestDocument | null>;
    findByIdempotencyKey(doctorId: string, patientId: string, idempotencyKey: string): Promise<ITestRequestDocument[]>;
    findActiveDuplicate(patientId: string, normalizedTestName: string, requestedDate: Date): Promise<ITestRequestDocument | null>;
    findPaginated(filter: TestRequestPaginatedFilter): Promise<{
        items: ITestRequestDocument[];
        total: number;
        summary: TestRequestSummaryCountsDTO;
    }>;
    findPaginatedForAdmin?(filter: AdminTestRequestPaginatedFilter): Promise<{
        items: ITestRequestDocument[];
        total: number;
        summary: TestRequestSummaryCountsDTO;
    }>;
    cancelRequest(requestId: string, cancelledBy: string, cancelReason?: string): Promise<ITestRequestDocument | null>;
    markReportSubmitted(requestId: string, patientId: string, data: MarkReportSubmittedRepoData): Promise<ITestRequestDocument | null>;
    reviewReport?(requestId: string, doctorId: string, data: ReviewTestRequestRepoData): Promise<ITestRequestDocument | null>;
}
//# sourceMappingURL=ITestRequest.repository.d.ts.map