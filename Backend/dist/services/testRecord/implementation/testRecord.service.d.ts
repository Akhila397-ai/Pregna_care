import "reflect-metadata";
import type { ITestRecordRepository } from "../../../repositories/testRecord/interface/ITestRecord.repository.js";
import type { IPrimaryDoctorRepository } from "../../../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../../../repositories/appointment/interface/IAppointment.repository.js";
import type { IScheduleRepository } from "../../../repositories/schedule/interface/ISchedule.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IStorageService } from "../../storage/interface/IStorage.service.js";
import type { UploadedMedicalFile } from "../../medicalRecord/interface/IMedicalRecord.service.js";
import type { ITestRecordService, TestReportFileStreamDTO, TestRequester } from "../interface/ITestRecord.service.js";
import { AdminTestOverviewDTO, AssignedPatientSummaryDTO, CreateTestRecordDTO, PaginatedTestsDTO, TestFilterQueryDTO, TestRecordDTO, UpdateTestRecordDTO, UpdateTestStatusDTO } from "../../../dtos/testRecord.dto.js";
export declare class TestRecordService implements ITestRecordService {
    private testRecordRepository;
    private primaryDoctorRepository;
    private appointmentRepository;
    private scheduleRepository;
    private userRepository;
    private storageService;
    constructor(testRecordRepository: ITestRecordRepository, primaryDoctorRepository: IPrimaryDoctorRepository, appointmentRepository: IAppointmentRepository, scheduleRepository: IScheduleRepository, userRepository: IUserRepository, storageService: IStorageService);
    private verifyDoctorPatientAccess;
    private authorizeTestRead;
    private createLinkedScheduleItem;
    private syncScheduleItemOnUpdate;
    getAssignedPatients(doctorId: string): Promise<AssignedPatientSummaryDTO[]>;
    createTest(doctorId: string, dto: CreateTestRecordDTO): Promise<TestRecordDTO>;
    getTests(requester: TestRequester, query: TestFilterQueryDTO): Promise<PaginatedTestsDTO>;
    getTestById(requester: TestRequester, testId: string): Promise<TestRecordDTO>;
    updateTest(doctorId: string, testId: string, dto: UpdateTestRecordDTO): Promise<TestRecordDTO>;
    updateTestStatus(doctorId: string, testId: string, dto: UpdateTestStatusDTO): Promise<TestRecordDTO>;
    uploadReport(doctorId: string, testId: string, file?: UploadedMedicalFile): Promise<TestRecordDTO>;
    getReportFile(requester: TestRequester, testId: string): Promise<TestReportFileStreamDTO>;
    getReportSignedUrl(requester: TestRequester, testId: string, disposition: "inline" | "attachment"): Promise<{
        url: string;
        expiresIn: number;
    }>;
    deleteTest(doctorId: string, testId: string): Promise<void>;
    getAdminOverview(): Promise<AdminTestOverviewDTO>;
}
//# sourceMappingURL=testRecord.service.d.ts.map