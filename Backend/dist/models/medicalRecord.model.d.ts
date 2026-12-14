import mongoose, { Document } from "mongoose";
export declare const MEDICAL_RECORD_CATEGORIES: readonly ["ultrasound", "blood_test", "prescription", "lab_report", "consultation", "scan", "other"];
export type MedicalRecordCategory = (typeof MEDICAL_RECORD_CATEGORIES)[number];
export declare const MEDICAL_RECORD_MIME_TYPES: readonly ["application/pdf", "image/jpeg", "image/png"];
export type MedicalRecordMimeType = (typeof MEDICAL_RECORD_MIME_TYPES)[number];
export declare const STORAGE_PROVIDERS: readonly ["b2", "s3", "local"];
export type MedicalRecordStorageProvider = (typeof STORAGE_PROVIDERS)[number];
export declare const MEDICAL_RECORD_REVIEW_STATUSES: readonly ["pending_review", "reviewed"];
export type MedicalRecordReviewStatus = (typeof MEDICAL_RECORD_REVIEW_STATUSES)[number];
export interface IMedicalRecordDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    doctorId?: mongoose.Types.ObjectId | null;
    testRequestId?: mongoose.Types.ObjectId | null;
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
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IMedicalRecordDocument, {}, {}, {}, mongoose.Document<unknown, {}, IMedicalRecordDocument, {}, mongoose.DefaultSchemaOptions> & IMedicalRecordDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IMedicalRecordDocument>;
export default _default;
//# sourceMappingURL=medicalRecord.model.d.ts.map