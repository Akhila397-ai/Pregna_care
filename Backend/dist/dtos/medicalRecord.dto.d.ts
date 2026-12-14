import { MedicalRecordCategory, MedicalRecordMimeType, MedicalRecordReviewStatus } from "../models/medicalRecord.model.js";
export type MedicalRecordSortOrder = "newest" | "oldest" | "upload_newest" | "upload_oldest";
export interface MedicalRecordDTO {
    id: string;
    patientId?: string;
    doctorId?: string;
    testRequestId?: string;
    reviewStatus?: MedicalRecordReviewStatus | null;
    source?: "test_request" | "patient_independent";
    title: string;
    category: MedicalRecordCategory;
    description?: string;
    documentDate: string;
    uploadDate: string;
    fileName: string;
    originalFileName: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    createdAt: string;
    updatedAt: string;
}
export interface CreateMedicalRecordInputDTO {
    title: string;
    category: MedicalRecordCategory;
    documentDate: string;
    description?: string;
    testRequestId?: string;
    doctorId?: string;
    reviewStatus?: MedicalRecordReviewStatus;
}
export interface MedicalRecordFilterQueryDTO {
    page: number;
    limit: number;
    category?: MedicalRecordCategory;
    startDate?: string;
    endDate?: string;
    search?: string;
    sort: MedicalRecordSortOrder;
}
export interface MedicalRecordPaginationDTO {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}
export interface MedicalRecordSummaryDTO {
    totalDocuments: number;
    ultrasoundCount: number;
    bloodTestCount: number;
    recentUploadsCount: number;
}
export interface PaginatedMedicalRecordsDTO {
    items: MedicalRecordDTO[];
    pagination: MedicalRecordPaginationDTO;
    summary: MedicalRecordSummaryDTO;
}
export interface MedicalRecordFileStreamDTO {
    stream: NodeJS.ReadableStream;
    mimeType: MedicalRecordMimeType;
    fileName: string;
    fileSize: number;
}
//# sourceMappingURL=medicalRecord.dto.d.ts.map