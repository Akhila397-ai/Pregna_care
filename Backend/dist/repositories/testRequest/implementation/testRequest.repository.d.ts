import { ITestRequestDocument } from "../../../models/testRequest.model.js";
import { TestRequestSummaryCountsDTO } from "../../../dtos/testRequest.dto.js";
import { AdminTestRequestPaginatedFilter, CreateTestRequestRepoData, ITestRequestRepository, MarkReportSubmittedRepoData, ReviewTestRequestRepoData, TestRequestPaginatedFilter } from "../interface/ITestRequest.repository.js";
export declare class TestRequestRepository implements ITestRequestRepository {
    createMany(data: CreateTestRequestRepoData[]): Promise<ITestRequestDocument[]>;
    findById(requestId: string): Promise<ITestRequestDocument | null>;
    findByIdempotencyKey(doctorId: string, patientId: string, idempotencyKey: string): Promise<ITestRequestDocument[]>;
    findActiveDuplicate(patientId: string, normalizedTestName: string, requestedDate: Date): Promise<ITestRequestDocument | null>;
    findPaginated(filter: TestRequestPaginatedFilter): Promise<{
        items: ITestRequestDocument[];
        total: number;
        summary: TestRequestSummaryCountsDTO;
    }>;
    findPaginatedForAdmin(filter: AdminTestRequestPaginatedFilter): Promise<{
        items: ITestRequestDocument[];
        total: number;
        summary: TestRequestSummaryCountsDTO;
    }>;
    cancelRequest(requestId: string, cancelledBy: string, cancelReason?: string): Promise<ITestRequestDocument | null>;
    markReportSubmitted(requestId: string, patientId: string, data: MarkReportSubmittedRepoData): Promise<ITestRequestDocument | null>;
    reviewReport(requestId: string, doctorId: string, data: ReviewTestRequestRepoData): Promise<ITestRequestDocument | null>;
}
//# sourceMappingURL=testRequest.repository.d.ts.map