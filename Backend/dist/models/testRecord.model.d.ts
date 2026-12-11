import mongoose, { Document } from "mongoose";
import { MedicalRecordMimeType, MedicalRecordStorageProvider } from "./medicalRecord.model.js";
export declare const TEST_TYPES: readonly ["blood_test", "urine_test", "ultrasound_scan", "nt_scan", "anomaly_scan", "growth_scan", "gtt", "genetic_screening", "thyroid_test", "other"];
export type TestType = (typeof TEST_TYPES)[number];
export declare const TEST_STATUSES: readonly ["scheduled", "completed", "cancelled", "results_available"];
export type TestStatus = (typeof TEST_STATUSES)[number];
export interface ITestReport {
    fileName: string;
    originalFileName: string;
    fileKey: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    storageProvider: MedicalRecordStorageProvider;
    uploadedAt: Date;
}
export interface ITestRecordDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    doctorId: mongoose.Types.ObjectId;
    appointmentId?: mongoose.Types.ObjectId | null;
    scheduleItemId?: mongoose.Types.ObjectId | null;
    testName: string;
    testType: TestType;
    testDate: Date;
    testTime?: string;
    hospitalName: string;
    description?: string;
    instructions?: string;
    resultsSummary?: string;
    status: TestStatus;
    report?: ITestReport | null;
    reminder: {
        enabled: boolean;
        reminderTime?: string;
    };
    notes?: string;
    deletedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ITestRecordDocument, {}, {}, {}, mongoose.Document<unknown, {}, ITestRecordDocument, {}, mongoose.DefaultSchemaOptions> & ITestRecordDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ITestRecordDocument>;
export default _default;
//# sourceMappingURL=testRecord.model.d.ts.map