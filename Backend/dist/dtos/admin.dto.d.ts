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
    fastingRequired: boolean;
    instructions?: string;
    notes?: string;
    submittedReports: AdminTestRequestSubmittedReportDTO[];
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
//# sourceMappingURL=admin.dto.d.ts.map