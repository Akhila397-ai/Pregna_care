import mongoose, { Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";
import { MedicalRecordMimeType, MedicalRecordStorageProvider } from "./medicalRecord.model.js";
export declare const PRESCRIPTION_STATUSES: readonly ["draft", "active", "completed", "cancelled"];
export type PrescriptionStatus = (typeof PRESCRIPTION_STATUSES)[number];
export interface IPrescriptionMedication {
    medicationName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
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
    visibility: RecordVisibility;
    sharedAt?: Date | null;
    sharedBy?: mongoose.Types.ObjectId | null;
    document?: IPrescriptionDocumentFile | null;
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