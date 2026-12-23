import { Readable } from "node:stream";
import { AdminDashboardStatsDTO, AdminPremiumOverviewDTO, AdminSubscriptionsQueryDTO, AdminTestRequestDetailDTO, AdminTestRequestFilterQueryDTO, AdminUserGrowthDTO, CreateSubscriptionPlanDTO, DocumentPresignedUrlDTO, GetMappedDoctorsResponse, GetMappedUsersResponse, PaginatedAdminSubscriptionsDTO, PaginatedAdminTestRequestsDTO, UpdateSubscriptionPlanDTO, UserGrowthPeriod, VerifyDoctorDTO } from "../../../dtos/admin.dto.js";
import type { SubscriptionPlanDTO } from "../../../dtos/subscription.dto.js";
import { MessageResponseDTO } from "../../../dtos/auth.dto.js";
export type DocumentType = "degreeCertificate" | "registrationCertificate" | "governmentId";
export interface AdminDocumentStreamDTO {
    stream: Readable;
    mimeType: string;
    fileName: string;
    fileSize?: number;
}
export interface IAdminService {
    getAllUsers(page: number, limit: number): Promise<GetMappedUsersResponse>;
    blockUser(userId: string): Promise<MessageResponseDTO>;
    unblockUser(userId: string): Promise<MessageResponseDTO>;
    deleteUser(userId: string): Promise<MessageResponseDTO>;
    getAllDoctors(page: number, limit: number): Promise<GetMappedDoctorsResponse>;
    approveDoctor(doctorId: string, adminId: string): Promise<MessageResponseDTO>;
    verifyDoctor(doctorId: string, adminId: string, dto: VerifyDoctorDTO): Promise<MessageResponseDTO>;
    rejectDoctor(doctorId: string, adminId: string, rejectionReason?: string): Promise<MessageResponseDTO>;
    blockDoctor(doctorId: string): Promise<MessageResponseDTO>;
    unblockDoctor(doctorId: string): Promise<MessageResponseDTO>;
    deleteDoctor(doctorId: string): Promise<MessageResponseDTO>;
    getDoctorDocumentUrl(doctorId: string, documentType: DocumentType): Promise<DocumentPresignedUrlDTO>;
    getDoctorDocumentFile(doctorId: string, documentType: DocumentType): Promise<AdminDocumentStreamDTO>;
    getDashboardStats(): Promise<AdminDashboardStatsDTO>;
    getTestRequests(query: AdminTestRequestFilterQueryDTO): Promise<PaginatedAdminTestRequestsDTO>;
    getTestRequestById(requestId: string): Promise<AdminTestRequestDetailDTO>;
    getTestRequestReportFile(requestId: string, recordId: string): Promise<AdminDocumentStreamDTO>;
    getPremiumOverview(): Promise<AdminPremiumOverviewDTO>;
    getAllPlans(): Promise<SubscriptionPlanDTO[]>;
    createPlan(dto: CreateSubscriptionPlanDTO): Promise<SubscriptionPlanDTO>;
    updatePlan(planId: string, dto: UpdateSubscriptionPlanDTO): Promise<SubscriptionPlanDTO>;
    getSubscriptions(query: AdminSubscriptionsQueryDTO): Promise<PaginatedAdminSubscriptionsDTO>;
    getUserGrowthAnalytics(period: UserGrowthPeriod): Promise<AdminUserGrowthDTO>;
}
//# sourceMappingURL=IAdmin.service.d.ts.map