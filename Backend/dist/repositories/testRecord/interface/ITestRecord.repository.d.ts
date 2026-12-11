import { ITestRecordDocument, ITestReport, TestStatus, TestType } from "../../../models/testRecord.model.js";
import { TestSortOrder, TestSummaryCountsDTO } from "../../../dtos/testRecord.dto.js";
export interface CreateTestRecordRepoData {
    patientId: string;
    doctorId: string;
    appointmentId?: string;
    scheduleItemId?: string | null;
    testName: string;
    testType: TestType;
    testDate: Date;
    testTime?: string;
    hospitalName: string;
    description?: string;
    instructions?: string;
    resultsSummary?: string;
    status: TestStatus;
    reminder: {
        enabled: boolean;
        reminderTime?: string;
    };
    notes?: string;
}
export interface UpdateTestRecordRepoData {
    testName?: string;
    testType?: TestType;
    testDate?: Date;
    testTime?: string | null;
    hospitalName?: string;
    description?: string | null;
    instructions?: string | null;
    resultsSummary?: string | null;
    status?: TestStatus;
    scheduleItemId?: string | null;
    reminder?: {
        enabled: boolean;
        reminderTime?: string;
    };
    notes?: string | null;
}
export interface TestPaginatedFilter {
    page: number;
    limit: number;
    patientId?: string;
    doctorId?: string;
    testType?: TestType;
    status?: TestStatus;
    startDate?: Date;
    endDate?: Date;
    bucket?: "upcoming" | "completed" | "all";
    sort: TestSortOrder;
}
export interface ITestRecordRepository {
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
//# sourceMappingURL=ITestRecord.repository.d.ts.map