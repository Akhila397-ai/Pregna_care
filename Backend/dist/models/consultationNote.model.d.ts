import mongoose, { Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";
export declare const CARE_VISIBILITIES: readonly ["private", "shared_with_patient"];
export declare const CONSULTATION_TYPES: readonly ["routine_antenatal", "follow_up", "report_review", "urgent", "other"];
export type ConsultationType = (typeof CONSULTATION_TYPES)[number];
export declare const CONSULTATION_RECORD_STATUSES: readonly ["draft", "finalized"];
export type ConsultationRecordStatus = (typeof CONSULTATION_RECORD_STATUSES)[number];
export declare const CONSULTATION_AUDIT_ACTIONS: readonly ["created", "updated", "amended", "finalized", "shared"];
export type ConsultationAuditAction = (typeof CONSULTATION_AUDIT_ACTIONS)[number];
export interface IConsultationAuditEntry {
    action: ConsultationAuditAction;
    actorId: mongoose.Types.ObjectId;
    actorName?: string;
    timestamp: Date;
    reason?: string;
    changedFields?: string[];
    summarySnapshot?: string;
}
export interface IConsultationNoteDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    doctorId: mongoose.Types.ObjectId;
    doctorApplicationId?: mongoose.Types.ObjectId | null;
    appointmentId?: mongoose.Types.ObjectId | null;
    consultationDate: Date;
    consultationType: ConsultationType;
    pregnancyWeek?: number;
    trimester?: number;
    chiefComplaints?: string;
    summary: string;
    symptomsOrConcerns?: string;
    relevantMedicalHistory?: string;
    clinicalObservations?: string;
    examinationFindings?: string;
    assessment?: string;
    diagnosis?: string;
    treatmentPlan?: string;
    recommendations?: string;
    patientInstructions?: string;
    additionalInstructions?: string;
    followUpRecommended: boolean;
    followUpTimeframe?: string;
    additionalTestsRequired: boolean;
    privateNotes?: string;
    status: ConsultationRecordStatus;
    finalizedAt?: Date | null;
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: mongoose.Types.ObjectId | null;
    auditHistory: IConsultationAuditEntry[];
    deletedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IConsultationNoteDocument, {}, {}, {}, mongoose.Document<unknown, {}, IConsultationNoteDocument, {}, mongoose.DefaultSchemaOptions> & IConsultationNoteDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IConsultationNoteDocument>;
export default _default;
//# sourceMappingURL=consultationNote.model.d.ts.map