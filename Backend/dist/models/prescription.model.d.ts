import mongoose, { Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";
import { MedicalRecordMimeType, MedicalRecordStorageProvider } from "./medicalRecord.model.js";
export declare const PRESCRIPTION_STATUSES: readonly ["draft", "active", "completed", "cancelled"];
export type PrescriptionStatus = (typeof PRESCRIPTION_STATUSES)[number];
export declare const MEDICATION_ROUTES: readonly ["oral", "topical", "intravenous", "intramuscular", "subcutaneous", "inhalation", "ophthalmic", "otic", "nasal", "other"];
export type MedicationRoute = (typeof MEDICATION_ROUTES)[number];
export declare const MEAL_TIMINGS: readonly ["before_food", "after_food", "with_food", "anytime"];
export type MealTiming = (typeof MEAL_TIMINGS)[number];
export declare const MEDICATION_STATUSES: readonly ["active", "discontinued"];
export type MedicationStatus = (typeof MEDICATION_STATUSES)[number];
export declare const PRESCRIPTION_AUDIT_ACTIONS: readonly ["created", "updated", "amended", "verified", "shared", "discontinued", "medication_discontinued", "document_uploaded"];
export type PrescriptionAuditAction = (typeof PRESCRIPTION_AUDIT_ACTIONS)[number];
export interface IPrescriptionMedication {
    medicationName: string;
    dosage: string;
    frequency: string;
    route?: MedicationRoute;
    duration: string;
    startDate?: Date;
    endDate?: Date;
    mealTiming?: MealTiming;
    instructions?: string;
    status?: MedicationStatus;
    discontinuedAt?: Date | null;
    discontinuedBy?: mongoose.Types.ObjectId | null;
    discontinueReason?: string;
}
export interface IPrescriptionAuditEntry {
    action: PrescriptionAuditAction;
    actorId: mongoose.Types.ObjectId;
    actorName?: string;
    timestamp: Date;
    reason?: string;
    changedFields?: string[];
}
export interface IPrescriptionDocumentFile {
    fileName: string;
    originalFileName: string;
    fileKey: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    storageProvider: MedicalRecordStorageProvider;
    uploadedAt: Date;
}
export interface IPrescriptionDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    doctorId: mongoose.Types.ObjectId;
    doctorApplicationId?: mongoose.Types.ObjectId | null;
    appointmentId?: mongoose.Types.ObjectId | null;
    consultationNoteId?: mongoose.Types.ObjectId | null;
    prescriptionDate: Date;
    medications: IPrescriptionMedication[];
    generalInstructions?: string;
    status: PrescriptionStatus;
    doctorVerified: boolean;
    verifiedAt?: Date | null;
    discontinueReason?: string;
    discontinuedAt?: Date | null;
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: mongoose.Types.ObjectId | null;
    document?: IPrescriptionDocumentFile | null;
    auditHistory: IPrescriptionAuditEntry[];
    deletedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IPrescriptionDocument, {}, {}, {}, mongoose.Document<unknown, {}, IPrescriptionDocument, {}, mongoose.DefaultSchemaOptions> & IPrescriptionDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IPrescriptionDocument>;
export default _default;
//# sourceMappingURL=prescription.model.d.ts.map