import { TestStatus, TestType } from "../models/testRecord.model.js";
import { MedicalRecordMimeType } from "../models/medicalRecord.model.js";
export type TestSortOrder = "newest" | "oldest";
export interface TestReportDTO {
    fileName: string;
    originalFileName: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    uploadedAt: string;
}
export interface TestReminderDTO {
    enabled: boolean;
    reminderTime?: string;
}
export interface TestRecordDTO {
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
    report: TestReportDTO | null;
    reminder: TestReminderDTO;
    notes?: string;
    source: "doctor";
    createdAt: string;
    updatedAt: string;
}
export interface CreateTestRecordDTO {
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
    reminder?: TestReminderDTO;
    notes?: string;
}
export interface UpdateTestRecordDTO {
    testName?: string;
    testType?: TestType;
    testDate?: string;
    testTime?: string | null;
    hospitalName?: string;
    description?: string | null;
    instructions?: string | null;
    resultsSummary?: string | null;
    status?: TestStatus;
    reminder?: TestReminderDTO;
    notes?: string | null;
}
export interface UpdateTestStatusDTO {
    status: TestStatus;
    resultsSummary?: string | null;
    notes?: string | null;
}
export interface TestFilterQueryDTO {
    page: number;
    limit: number;
    patientId?: string;
    testType?: TestType;
    status?: TestStatus;
    startDate?: string;
    endDate?: string;
    bucket?: "upcoming" | "completed" | "all";
    sort: TestSortOrder;
}
export interface TestPaginationDTO {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}
export interface TestSummaryCountsDTO {
    total: number;
    upcoming: number;
    completed: number;
    resultsAvailable: number;
    cancelled: number;
}
export interface PaginatedTestsDTO {
    items: TestRecordDTO[];
    pagination: TestPaginationDTO;
    summary: TestSummaryCountsDTO;
}
export interface AssignedPatientSummaryDTO {
    id: string;
    name: string;
    email?: string;
    pregnancyWeek?: number;
    relationshipType: "primary" | "appointment" | "both";
}
export interface AdminTestMonitorItemDTO {
    id: string;
    testType: TestType;
    testDate: string;
    hospitalName: string;
    status: TestStatus;
    hasReport: boolean;
    hasResults: boolean;
    createdAt: string;
}
export interface AdminTestOverviewDTO {
    summary: TestSummaryCountsDTO;
    byType: Array<{
        testType: TestType;
        count: number;
    }>;
    recentRecords: AdminTestMonitorItemDTO[];
}
//# sourceMappingURL=testRecord.dto.d.ts.map