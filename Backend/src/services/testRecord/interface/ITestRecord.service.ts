import {
  AdminTestOverviewDTO,
  AssignedPatientSummaryDTO,
  CreateTestRecordDTO,
  PaginatedTestsDTO,
  TestFilterQueryDTO,
  TestRecordDTO,
  UpdateTestRecordDTO,
  UpdateTestStatusDTO,
} from "../../../dtos/testRecord.dto.js";
import { UserRole } from "../../../types/roles.js";
import type {
  UploadedMedicalFile,
} from "../../medicalRecord/interface/IMedicalRecord.service.js";
import { MedicalRecordMimeType } from "../../../models/medicalRecord.model.js";

export interface TestRequester {
  userId: string;
  role: UserRole;
}

export interface TestReportFileStreamDTO {
  stream: NodeJS.ReadableStream;
  mimeType: MedicalRecordMimeType;
  fileName: string;
  fileSize: number;
}

export interface ITestRecordService {
  getAssignedPatients(doctorId: string): Promise<AssignedPatientSummaryDTO[]>;

  createTest(
    doctorId: string,
    dto: CreateTestRecordDTO
  ): Promise<TestRecordDTO>;

  getTests(
    requester: TestRequester,
    query: TestFilterQueryDTO
  ): Promise<PaginatedTestsDTO>;

  getTestById(
    requester: TestRequester,
    testId: string
  ): Promise<TestRecordDTO>;

  updateTest(
    doctorId: string,
    testId: string,
    dto: UpdateTestRecordDTO
  ): Promise<TestRecordDTO>;

  updateTestStatus(
    doctorId: string,
    testId: string,
    dto: UpdateTestStatusDTO
  ): Promise<TestRecordDTO>;

  uploadReport(
    doctorId: string,
    testId: string,
    file?: UploadedMedicalFile
  ): Promise<TestRecordDTO>;

  getReportFile(
    requester: TestRequester,
    testId: string
  ): Promise<TestReportFileStreamDTO>;

  getReportSignedUrl(
    requester: TestRequester,
    testId: string,
    disposition: "inline" | "attachment"
  ): Promise<{ url: string; expiresIn: number }>;

  deleteTest(doctorId: string, testId: string): Promise<void>;

  getAdminOverview(): Promise<AdminTestOverviewDTO>;
}
