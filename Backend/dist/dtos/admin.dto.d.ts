import { DoctorStatus } from "../types/doctor.js";
import type { TestRequestCategory, TestRequestPriority, TestRequestReviewStatus, TestRequestStatus } from "../models/testRequest.model.js";
import type { MedicalRecordMimeType } from "../models/medicalRecord.model.js";
import type { TestRequestSortOrder, TestRequestSummaryCountsDTO } from "./testRequest.dto.js";
export interface IUserMappedData {
    _id: string;
    userId: string;
    name: string;
    email: string;
    role: string;
    isBlocked: boolean;
    isDeleted: boolean;
    isVerified: boolean;
    imageUrl?: string;
    mobileNumber?: string;
    createdAt?: Date;
}
export interface GetMappedUsersResponse {
    users: IUserMappedData[];
    totalUsers: number;
    totalPages: number;
}
export interface AdminAuthDTO {
    id: string;
    name: string;
    email: string;
    role: string;
    isBlocked: boolean;
    isVerified: boolean;
}
export interface AdminAuthResponseDTO {
    admin: AdminAuthDTO;
    token: string;
}
export interface IDoctorsMappedData {
    _id: string;
    userId: string;
    name: string;
    email: string;
    phone?: string;
    imageUrl?: string;
    isBlocked: boolean;
    isDeleted: boolean;
    isVerified: boolean;
    fullName: string;
    specialization: string;
    qualification: string;
    experience: number;
    registrationNumber: string;
    consultationFee: number;
    clinicName: string;
    clinicAddress: string;
    availability: {
        days: string[];
        startTime: string;
        endTime: string;
    };
    profileImage?: string;
    hasDegreeCertificate: boolean;
    hasRegistrationCertificate: boolean;
    hasGovernmentId: boolean;
    status: DoctorStatus;
    rejectionReason?: string;
    verificationRemarks?: string;
    verifiedBy?: string;
    verifiedAt?: Date;
    createdAt?: Date;
}
export interface GetMappedDoctorsResponse {
    doctors: IDoctorsMappedData[];
    totalDoctors: number;
    totalPages: number;
    doctorPages?: number;
}
export interface VerifyDoctorDTO {
    action: "approve" | "reject" | "more_documents_required" | "under_review";
    remarks?: string;
}
export interface DocumentPresignedUrlDTO {
    url: string;
    expiresIn: number;
    storageMode?: "signed" | "stream";
}
export interface AdminDashboardStatsDTO {
    totalUsers: number;
    totalDoctors: number;
    pendingDoctors: number;
    approvedDoctors: number;
}
export type AdminTestRequestReportFilter = "uploaded" | "not_uploaded" | "awaiting_review" | "reviewed" | "additional_info_required";
export interface AdminTestRequestFilterQueryDTO {
    page: number;
    limit: number;
    search?: string;
    status?: TestRequestStatus;
    reportStatus?: AdminTestRequestReportFilter;
    sort: TestRequestSortOrder;
}
export interface AdminTestRequestSubmittedReportDTO {
    medicalRecordId?: string;
    originalFileName: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    reportDate: string;
    uploadedAt: string;
}
export interface AdminTestRequestReviewSummaryDTO {
    reviewStatus: TestRequestReviewStatus;
    additionalTestsRequired: boolean;
    followUpRecommended: boolean;
    sharedWithPatient: boolean;
    sharedAt?: string | null;
    reviewedBy: string;
    reviewedAt: string;
}
export interface AdminTestRequestDTO {
    id: string;
    patientId: string;
    patientName?: string;
    doctorId: string;
    doctorName?: string;
    orderGroupId: string;
    testName: string;
    category: TestRequestCategory;
    priority: TestRequestPriority;
    requestedDate: string;
    dueDate?: string | null;
    status: TestRequestStatus;
    reportUploaded: boolean;
    reportCount: number;
    reportSubmittedAt?: string | null;
    reviewStatus?: TestRequestReviewStatus | null;
    reviewedAt?: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface AdminTestRequestDetailDTO extends AdminTestRequestDTO {
    review?: AdminTestRequestReviewSummaryDTO | null;
    reviewHistory: AdminTestRequestReviewSummaryDTO[];
    cancelReason?: string;
    cancelledAt?: string | null;
}
export interface PaginatedAdminTestRequestsDTO {
    items: AdminTestRequestDTO[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
    summary: TestRequestSummaryCountsDTO;
}
export interface AdminPremiumRevenueByCurrencyDTO {
    currency: string;
    amount: number;
    paidCount: number;
}
export interface AdminPremiumOverviewDTO {
    totalPlans: number;
    activePlans: number;
    totalSubscriptions: number;
    activeSubscriptions: number;
    expiredSubscriptions: number;
    cancelledSubscriptions: number;
    pendingSubscriptions: number;
    premiumUsers: number;
    verifiedRevenue: AdminPremiumRevenueByCurrencyDTO[];
}
export interface CreateSubscriptionPlanDTO {
    name: string;
    description?: string;
    price: number;
    currency: string;
    durationDays: number;
    features: string[];
    isActive?: boolean;
}
export type UpdateSubscriptionPlanDTO = Partial<CreateSubscriptionPlanDTO>;
export interface AdminSubscriptionItemDTO {
    id: string;
    userId: string;
    patientName?: string;
    patientEmail?: string;
    planId: string;
    planName: string;
    planPrice: number;
    planCurrency: string;
    durationDays: number;
    status: "pending" | "active" | "expired" | "cancelled";
    startDate?: string | null;
    endDate?: string | null;
    cancelledAt?: string | null;
    paymentStatus: "created" | "paid" | "failed" | "none";
    paymentAmount?: number | null;
    paymentCurrency?: string | null;
    paidAt?: string | null;
    createdAt: string;
}
export interface AdminSubscriptionsQueryDTO {
    page: number;
    limit: number;
    search?: string;
    status?: "pending" | "active" | "expired" | "cancelled";
    sort: "newest" | "oldest";
}
export interface PaginatedAdminSubscriptionsDTO {
    items: AdminSubscriptionItemDTO[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
}
export type UserGrowthPeriod = "weekly" | "monthly" | "yearly";
export interface UserGrowthPointDTO {
    dateKey: string;
    label: string;
    total: number;
    patients: number;
    doctors: number;
}
export interface AdminUserGrowthDTO {
    period: UserGrowthPeriod;
    startDate: string;
    endDate: string;
    totalRegisteredUsers: number;
    totalPatients: number;
    totalDoctors: number;
    periodNewRegistrations: number;
    periodNewPatients: number;
    periodNewDoctors: number;
    series: UserGrowthPointDTO[];
}
//# sourceMappingURL=admin.dto.d.ts.map