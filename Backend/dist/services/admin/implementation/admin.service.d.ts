import "reflect-metadata";
import type { IAdminService, AdminDocumentStreamDTO } from "../interface/IAdmin.service.js";
import type { IAdminRepository } from "../../../repositories/admin/interface/IAdmin.repository.js";
import type { ITestRequestRepository } from "../../../repositories/testRequest/interface/ITestRequest.repository.js";
import type { IMedicalRecordRepository } from "../../../repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import { MessageResponseDTO } from "../../../dtos/auth.dto.js";
import { AdminDashboardStatsDTO, AdminTestRequestDetailDTO, AdminTestRequestFilterQueryDTO, DocumentPresignedUrlDTO, GetMappedDoctorsResponse, GetMappedUsersResponse, PaginatedAdminTestRequestsDTO, VerifyDoctorDTO } from "../../../dtos/admin.dto.js";
import type { IStorageService } from "../../storage/interface/IStorage.service.js";
import { DocumentType } from "../interface/IAdmin.service.js";
export declare class AdminService implements IAdminService {
    private adminRepository;
    private storageService;
    private testRequestRepository?;
    private medicalRecordRepository?;
    constructor(adminRepository: IAdminRepository, storageService: IStorageService, testRequestRepository?: ITestRequestRepository | undefined, medicalRecordRepository?: IMedicalRecordRepository | undefined);
    getAllUsers(page: number, limit: number): Promise<GetMappedUsersResponse>;
    blockUser(userId: string): Promise<MessageResponseDTO>;
    unblockUser(userId: string): Promise<MessageResponseDTO>;
    deleteUser(userId: string): Promise<MessageResponseDTO>;
    getAllDoctors(page: number, limit: number): Promise<GetMappedDoctorsResponse>;
    verifyDoctor(doctorId: string, adminId: string, dto: VerifyDoctorDTO): Promise<MessageResponseDTO>;
    approveDoctor(doctorId: string, adminId: string): Promise<MessageResponseDTO>;
    rejectDoctor(doctorId: string, adminId: string, rejectionReason?: string): Promise<MessageResponseDTO>;
    blockDoctor(doctorId: string): Promise<MessageResponseDTO>;
    unblockDoctor(doctorId: string): Promise<MessageResponseDTO>;
    deleteDoctor(doctorId: string): Promise<MessageResponseDTO>;
    private _resolveDocumentProvider;
    private _inferMimeType;
    private _resolveDoctorDocumentKeyAndProvider;
    getDoctorDocumentUrl(doctorId: string, documentType: DocumentType): Promise<DocumentPresignedUrlDTO>;
    getDoctorDocumentFile(doctorId: string, documentType: DocumentType): Promise<AdminDocumentStreamDTO>;
    getDashboardStats(): Promise<AdminDashboardStatsDTO>;
    getTestRequests(query: AdminTestRequestFilterQueryDTO): Promise<PaginatedAdminTestRequestsDTO>;
    getTestRequestById(requestId: string): Promise<AdminTestRequestDetailDTO>;
    getTestRequestReportFile(requestId: string, recordId: string): Promise<AdminDocumentStreamDTO>;
}
//# sourceMappingURL=admin.service.d.ts.map