import mongoose, { Document } from "mongoose";
import { MedicalRecordMimeType } from "./medicalRecord.model.js";
export declare const TEST_REQUEST_CATEGORIES: readonly ["blood_test", "ultrasound_scan", "urine_test", "other"];
export type TestRequestCategory = (typeof TEST_REQUEST_CATEGORIES)[number];
export declare const TEST_REQUEST_PRIORITIES: readonly ["routine", "urgent"];
export type TestRequestPriority = (typeof TEST_REQUEST_PRIORITIES)[number];
export declare const TEST_REQUEST_STATUSES: readonly ["REQUESTED", "CANCELLED", "AWAITING_REPORT", "REPORT_SUBMITTED", "ADDITIONAL_INFO_REQUIRED", "REVIEWED"];
export type TestRequestStatus = (typeof TEST_REQUEST_STATUSES)[number];
export declare const TEST_REQUEST_REVIEW_STATUSES: readonly ["reviewed", "additional_info_required"];
export type TestRequestReviewStatus = (typeof TEST_REQUEST_REVIEW_STATUSES)[number];
export interface ITestRequestReviewData {
    reviewStatus: TestRequestReviewStatus;
    clinicalObservations?: string;
    findings?: string;
    recommendations?: string;
    additionalInstructions?: string;
    additionalInfoMessage?: string;
    additionalTestsRequired: boolean;
    followUpRecommended: boolean;
    sharedWithPatient: boolean;
    sharedAt?: Date | null;
    reviewedBy: mongoose.Types.ObjectId;
    reviewedAt: Date;
}
export interface ITestRequestReviewHistoryEntry extends ITestRequestReviewData {
    medicalRecordIds?: mongoose.Types.ObjectId[];
}
export interface ITestRequestSubmittedReport {
    medicalRecordId?: mongoose.Types.ObjectId | null;
    fileName: string;
    originalFileName: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    reportDate: Date;
    uploadedAt: Date;
    patientNotes?: string;
}
export interface ITestRequestDocument extends Document {
    patientId: mongoose.Types.ObjectId;
    doctorId: mongoose.Types.ObjectId;
    primaryDoctorRelationshipId: mongoose.Types.ObjectId;
    createdBy: mongoose.Types.ObjectId;
    orderGroupId: string;
    idempotencyKey?: string;
    testName: string;
    normalizedTestName: string;
    category: TestRequestCategory;
    priority: TestRequestPriority;
    fastingRequired: boolean;
    instructions?: string;
    requestedDate: Date;
    dueDate?: Date | null;
    notes?: string;
    status: TestRequestStatus;
    medicalRecordId?: mongoose.Types.ObjectId | null;
    medicalRecordIds?: mongoose.Types.ObjectId[];
    submittedReport?: ITestRequestSubmittedReport | null;
    submittedReports?: ITestRequestSubmittedReport[];
    review?: ITestRequestReviewData | null;
    reviewHistory?: ITestRequestReviewHistoryEntry[];
    cancelReason?: string;
    cancelledAt?: Date | null;
    cancelledBy?: mongoose.Types.ObjectId | null;
    deletedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
declare const TestRequestModel: mongoose.Model<ITestRequestDocument, {}, {}, {}, mongoose.Document<unknown, {}, ITestRequestDocument, {}, mongoose.DefaultSchemaOptions> & ITestRequestDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ITestRequestDocument>;
export default TestRequestModel;
//# sourceMappingURL=testRequest.model.d.ts.map