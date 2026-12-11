import { ITestRecordDocument, ITestReport, TestType } from "../../../models/testRecord.model.js";
import { TestSummaryCountsDTO } from "../../../dtos/testRecord.dto.js";
import { CreateTestRecordRepoData, ITestRecordRepository, TestPaginatedFilter, UpdateTestRecordRepoData } from "../interface/ITestRecord.repository.js";
export declare class TestRecordRepository implements ITestRecordRepository {
    createTest(data: CreateTestRecordRepoData): Promise<ITestRecordDocument>;
    findById(testId: string): Promise<ITestRecordDocument | null>;
    findPaginated(filter: TestPaginatedFilter): Promise<{
        items: ITestRecordDocument[];
        total: number;
        summary: TestSummaryCountsDTO;
    }>;
    updateById(testId: string, data: UpdateTestRecordRepoData): Promise<ITestRecordDocument | null>;
    setReport(testId: string, report: ITestReport): Promise<ITestRecordDocument | null>;
    softDeleteById(testId: string): Promise<boolean>;
    getAdminOverview(limit?: number): Promise<{
        summary: TestSummaryCountsDTO;
        byType: Array<{
            testType: TestType;
            count: number;
        }>;
        recentRecords: ITestRecordDocument[];
    }>;
}
//# sourceMappingURL=testRecord.repository.d.ts.map