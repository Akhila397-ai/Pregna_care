import { RecordVisibility } from "../../../models/appointment.model.js";
import { IConsultationNoteDocument } from "../../../models/consultationNote.model.js";
import { FollowUpStatus, IFollowUpRecommendationDocument } from "../../../models/followUpRecommendation.model.js";
import { IPrescriptionDocument, IPrescriptionDocumentFile, IPrescriptionMedication, PrescriptionStatus } from "../../../models/prescription.model.js";
export interface CreateConsultationNoteRepoData {
    patientId: string;
    doctorId: string;
    doctorApplicationId?: string | null;
    appointmentId?: string;
    consultationDate: Date;
    summary: string;
    symptomsOrConcerns?: string;
    diagnosis?: string;
    treatmentPlan?: string;
    recommendations?: string;
    patientInstructions?: string;
    privateNotes?: string;
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: string | null;
}
export interface UpdateConsultationNoteRepoData {
    appointmentId?: string | null;
    consultationDate?: Date;
    summary?: string;
    symptomsOrConcerns?: string | null;
    diagnosis?: string | null;
    treatmentPlan?: string | null;
    recommendations?: string | null;
    patientInstructions?: string | null;
    privateNotes?: string | null;
    visibility?: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: string | null;
}
export interface CreatePrescriptionRepoData {
    patientId: string;
    doctorId: string;
    doctorApplicationId?: string | null;
    appointmentId?: string;
    consultationNoteId?: string;
    prescriptionDate: Date;
    medications: IPrescriptionMedication[];
    generalInstructions?: string;
    status: PrescriptionStatus;
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: string | null;
}
export interface UpdatePrescriptionRepoData {
    appointmentId?: string | null;
    consultationNoteId?: string | null;
    prescriptionDate?: Date;
    medications?: IPrescriptionMedication[];
    generalInstructions?: string | null;
    status?: PrescriptionStatus;
    visibility?: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: string | null;
}
export interface CreateFollowUpRepoData {
    patientId: string;
    doctorId: string;
    doctorApplicationId?: string | null;
    appointmentId?: string;
    testRecordId?: string;
    consultationNoteId?: string;
    scheduleItemId?: string | null;
    title: string;
    description?: string;
    recommendedDate?: Date | null;
    timeframe?: string;
    status: FollowUpStatus;
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: string | null;
    reminder: {
        enabled: boolean;
        reminderTime?: string;
    };
}
export interface UpdateFollowUpRepoData {
    appointmentId?: string | null;
    testRecordId?: string | null;
    consultationNoteId?: string | null;
    scheduleItemId?: string | null;
    title?: string;
    description?: string | null;
    recommendedDate?: Date | null;
    timeframe?: string | null;
    status?: FollowUpStatus;
    visibility?: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: string | null;
    reminder?: {
        enabled: boolean;
        reminderTime?: string;
    };
    completedAt?: Date | null;
    cancelledAt?: Date | null;
}
export interface ICareRepository {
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
//# sourceMappingURL=ICare.repository.d.ts.map