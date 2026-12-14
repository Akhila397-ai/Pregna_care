import "reflect-metadata";
import type { ITestRequestRepository } from "../../../repositories/testRequest/interface/ITestRequest.repository.js";
import type { IPrimaryDoctorRepository } from "../../../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IPushSubscriptionService } from "../../pushSubscription/interface/IPushSubscription.service.js";
import type { INotificationService } from "../../notification/interface/INotification.service.js";
import type { IMedicalRecordRepository } from "../../../repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { IMedicalRecordService, UploadedMedicalFile } from "../../medicalRecord/interface/IMedicalRecord.service.js";
import type { ITestRequestService, TestRequestActor } from "../interface/ITestRequest.service.js";
import { CancelTestRequestDTO, CreateTestRequestOrderDTO, CreateTestRequestOrderResultDTO, PaginatedTestRequestsDTO, ReviewTestRequestDTO, SubmitTestRequestReportDTO, TestRequestDTO, TestRequestFilterQueryDTO } from "../../../dtos/testRequest.dto.js";
export declare class TestRequestService implements ITestRequestService {
    private testRequestRepository;
    private primaryDoctorRepository;
    private userRepository;
    private pushSubscriptionService?;
    private medicalRecordService?;
    private notificationService?;
    private medicalRecordRepository?;
    constructor(testRequestRepository: ITestRequestRepository, primaryDoctorRepository: IPrimaryDoctorRepository, userRepository: IUserRepository, pushSubscriptionService?: IPushSubscriptionService | undefined, medicalRecordService?: IMedicalRecordService | undefined, notificationService?: INotificationService | undefined, medicalRecordRepository?: IMedicalRecordRepository | undefined);
    private verifyActivePrimaryDoctor;
    private notifyUserSafely;
    createTestRequests(doctorId: string, dto: CreateTestRequestOrderDTO): Promise<CreateTestRequestOrderResultDTO>;
    getTestRequests(requester: TestRequestActor, query: TestRequestFilterQueryDTO): Promise<PaginatedTestRequestsDTO>;
    getTestRequestById(requester: TestRequestActor, requestId: string): Promise<TestRequestDTO>;
    cancelTestRequest(doctorId: string, requestId: string, dto: CancelTestRequestDTO): Promise<TestRequestDTO>;
    submitReport(patientId: string, requestId: string, dto: SubmitTestRequestReportDTO, fileOrFiles?: UploadedMedicalFile | UploadedMedicalFile[]): Promise<TestRequestDTO>;
    reviewTestRequest(doctorId: string, requestId: string, dto: ReviewTestRequestDTO): Promise<TestRequestDTO>;
}
//# sourceMappingURL=testRequest.service.d.ts.map