import { IMedicalRecordDocument, MedicalRecordCategory, MedicalRecordMimeType, MedicalRecordReviewStatus, MedicalRecordStorageProvider } from "../../../models/medicalRecord.model.js";
import { MedicalRecordSortOrder, MedicalRecordSummaryDTO } from "../../../dtos/medicalRecord.dto.js";
export interface CreateMedicalRecordRepoData {
    patientId: string;
    doctorId?: string | null;
    testRequestId?: string | null;
    reviewStatus?: MedicalRecordReviewStatus | null;
    title: string;
    category: MedicalRecordCategory;
    description?: string;
    documentDate: Date;
    fileName: string;
    originalFileName: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    storageKey: string;
    storageProvider: MedicalRecordStorageProvider;
}
export interface MedicalRecordPaginatedFilter {
    page: number;
    limit: number;
    category?: MedicalRecordCategory;
    startDate?: Date;
    endDate?: Date;
    search?: string;
    sort: MedicalRecordSortOrder;
}
export interface IMedicalRecordRepository {
    createRecord(data: CreateMedicalRecordRepoData): Promise<IMedicalRecordDocument>;
    findById(recordId: string): Promise<IMedicalRecordDocument | null>;
    findByIdForPatient(recordId: string, patientId: string): Promise<IMedicalRecordDocument | null>;
    findPaginatedByPatient(patientId: string, filter: MedicalRecordPaginatedFilter): Promise<{
        items: IMedicalRecordDocument[];
        total: number;
        summary: MedicalRecordSummaryDTO;
    }>;
    deleteByIdForPatient(recordId: string, patientId: string): Promise<IMedicalRecordDocument | null>;
    updateReviewStatusByTestRequest?(testRequestId: string, reviewStatus: MedicalRecordReviewStatus): Promise<void>;
}
//# sourceMappingURL=IMedicalRecord.repository.d.ts.map