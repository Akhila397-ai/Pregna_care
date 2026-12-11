import { IConsultationNoteDocument } from "../../../models/consultationNote.model.js";
import { IPrescriptionDocument, IPrescriptionDocumentFile, PrescriptionStatus } from "../../../models/prescription.model.js";
import { FollowUpStatus, IFollowUpRecommendationDocument } from "../../../models/followUpRecommendation.model.js";
import { RecordVisibility } from "../../../models/appointment.model.js";
import { CreateConsultationNoteRepoData, CreateFollowUpRepoData, CreatePrescriptionRepoData, ICareRepository, UpdateConsultationNoteRepoData, UpdateFollowUpRepoData, UpdatePrescriptionRepoData } from "../interface/ICare.repository.js";
export declare class CareRepository implements ICareRepository {
    createConsultationNote(data: CreateConsultationNoteRepoData): Promise<IConsultationNoteDocument>;
    findConsultationById(consultationId: string, options?: {
        patientId?: string;
        sharedOnly?: boolean;
    }): Promise<IConsultationNoteDocument | null>;
    findConsultationsForPatientShared(patientId: string): Promise<IConsultationNoteDocument[]>;
    findConsultationsForDoctor(doctorId: string, filters?: {
        patientId?: string;
        visibility?: RecordVisibility;
    }): Promise<IConsultationNoteDocument[]>;
    updateConsultationById(consultationId: string, data: UpdateConsultationNoteRepoData): Promise<IConsultationNoteDocument | null>;
    softDeleteConsultationById(consultationId: string): Promise<boolean>;
    createPrescription(data: CreatePrescriptionRepoData): Promise<IPrescriptionDocument>;
    findPrescriptionById(prescriptionId: string, options?: {
        patientId?: string;
        sharedPublishedOnly?: boolean;
    }): Promise<IPrescriptionDocument | null>;
    findPrescriptionsForPatientShared(patientId: string): Promise<IPrescriptionDocument[]>;
    findPrescriptionsForDoctor(doctorId: string, filters?: {
        patientId?: string;
        status?: PrescriptionStatus;
        visibility?: RecordVisibility;
    }): Promise<IPrescriptionDocument[]>;
    updatePrescriptionById(prescriptionId: string, data: UpdatePrescriptionRepoData): Promise<IPrescriptionDocument | null>;
    setPrescriptionDocument(prescriptionId: string, file: IPrescriptionDocumentFile): Promise<IPrescriptionDocument | null>;
    softDeletePrescriptionById(prescriptionId: string): Promise<boolean>;
    createFollowUp(data: CreateFollowUpRepoData): Promise<IFollowUpRecommendationDocument>;
    findFollowUpById(followUpId: string, options?: {
        patientId?: string;
        sharedOnly?: boolean;
    }): Promise<IFollowUpRecommendationDocument | null>;
    findFollowUpsForPatientShared(patientId: string): Promise<IFollowUpRecommendationDocument[]>;
    findFollowUpsForDoctor(doctorId: string, filters?: {
        patientId?: string;
        status?: FollowUpStatus;
        visibility?: RecordVisibility;
    }): Promise<IFollowUpRecommendationDocument[]>;
    updateFollowUpById(followUpId: string, data: UpdateFollowUpRepoData): Promise<IFollowUpRecommendationDocument | null>;
    softDeleteFollowUpById(followUpId: string): Promise<boolean>;
}
//# sourceMappingURL=care.repository.d.ts.map