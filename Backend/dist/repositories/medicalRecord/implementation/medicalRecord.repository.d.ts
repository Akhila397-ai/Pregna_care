import { IMedicalRecordDocument, MedicalRecordReviewStatus } from "../../../models/medicalRecord.model.js";
import { MedicalRecordSummaryDTO } from "../../../dtos/medicalRecord.dto.js";
import { CreateMedicalRecordRepoData, IMedicalRecordRepository, MedicalRecordPaginatedFilter } from "../interface/IMedicalRecord.repository.js";
export declare class MedicalRecordRepository implements IMedicalRecordRepository {
    createRecord(data: CreateMedicalRecordRepoData): Promise<IMedicalRecordDocument>;
    findById(recordId: string): Promise<IMedicalRecordDocument | null>;
    findByIdForPatient(recordId: string, patientId: string): Promise<IMedicalRecordDocument | null>;
    findPaginatedByPatient(patientId: string, filter: MedicalRecordPaginatedFilter): Promise<{
        items: IMedicalRecordDocument[];
        total: number;
        summary: MedicalRecordSummaryDTO;
    }>;
    deleteByIdForPatient(recordId: string, patientId: string): Promise<IMedicalRecordDocument | null>;
    updateReviewStatusByTestRequest(testRequestId: string, reviewStatus: MedicalRecordReviewStatus): Promise<void>;
}
//# sourceMappingURL=medicalRecord.repository.d.ts.map