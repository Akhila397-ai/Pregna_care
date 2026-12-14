import {
  CancelTestRequestDTO,
  CreateTestRequestOrderDTO,
  CreateTestRequestOrderResultDTO,
  PaginatedTestRequestsDTO,
  ReviewTestRequestDTO,
  SubmitTestRequestReportDTO,
  TestRequestDTO,
  TestRequestFilterQueryDTO,
} from "../../../dtos/testRequest.dto.js";
import type { UploadedMedicalFile } from "../../medicalRecord/interface/IMedicalRecord.service.js";
import { UserRole } from "../../../types/roles.js";

export interface TestRequestActor {
  userId: string;
  role: UserRole;
}

export interface ITestRequestService {
  createTestRequests(
    doctorId: string,
    dto: CreateTestRequestOrderDTO
  ): Promise<CreateTestRequestOrderResultDTO>;

  getTestRequests(
    requester: TestRequestActor,
    query: TestRequestFilterQueryDTO
  ): Promise<PaginatedTestRequestsDTO>;

  getTestRequestById(
    requester: TestRequestActor,
    requestId: string
  ): Promise<TestRequestDTO>;

  cancelTestRequest(
    doctorId: string,
    requestId: string,
    dto: CancelTestRequestDTO
  ): Promise<TestRequestDTO>;

  submitReport(
    patientId: string,
    requestId: string,
    dto: SubmitTestRequestReportDTO,
    fileOrFiles?: UploadedMedicalFile | UploadedMedicalFile[]
  ): Promise<TestRequestDTO>;

  reviewTestRequest(
    doctorId: string,
    requestId: string,
    dto: ReviewTestRequestDTO
  ): Promise<TestRequestDTO>;
}
