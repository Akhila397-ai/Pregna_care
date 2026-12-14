import mongoose, { Schema, Document } from "mongoose";
import {
  MEDICAL_RECORD_MIME_TYPES,
  MedicalRecordMimeType,
} from "./medicalRecord.model.js";

export const TEST_REQUEST_CATEGORIES = [
  "blood_test",
  "ultrasound_scan",
  "urine_test",
  "other",
] as const;

export type TestRequestCategory = (typeof TEST_REQUEST_CATEGORIES)[number];

export const TEST_REQUEST_PRIORITIES = ["routine", "urgent"] as const;

export type TestRequestPriority = (typeof TEST_REQUEST_PRIORITIES)[number];

export const TEST_REQUEST_STATUSES = [
  "REQUESTED",
  "CANCELLED",
  "AWAITING_REPORT",
  "REPORT_SUBMITTED",
  "ADDITIONAL_INFO_REQUIRED",
  "REVIEWED",
] as const;

export type TestRequestStatus = (typeof TEST_REQUEST_STATUSES)[number];

export const TEST_REQUEST_REVIEW_STATUSES = [
  "reviewed",
  "additional_info_required",
] as const;

export type TestRequestReviewStatus =
  (typeof TEST_REQUEST_REVIEW_STATUSES)[number];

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

const ReviewDataSchema = new Schema<ITestRequestReviewData>(
  {
    reviewStatus: {
      type: String,
      enum: [...TEST_REQUEST_REVIEW_STATUSES],
      required: true,
    },
    clinicalObservations: { type: String, trim: true, maxlength: 2000 },
    findings: { type: String, trim: true, maxlength: 2000 },
    recommendations: { type: String, trim: true, maxlength: 2000 },
    additionalInstructions: { type: String, trim: true, maxlength: 1500 },
    additionalInfoMessage: { type: String, trim: true, maxlength: 1000 },
    additionalTestsRequired: { type: Boolean, default: false },
    followUpRecommended: { type: Boolean, default: false },
    sharedWithPatient: { type: Boolean, default: false },
    sharedAt: { type: Date, default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reviewedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const ReviewHistoryEntrySchema = new Schema<ITestRequestReviewHistoryEntry>(
  {
    reviewStatus: {
      type: String,
      enum: [...TEST_REQUEST_REVIEW_STATUSES],
      required: true,
    },
    clinicalObservations: { type: String, trim: true, maxlength: 2000 },
    findings: { type: String, trim: true, maxlength: 2000 },
    recommendations: { type: String, trim: true, maxlength: 2000 },
    additionalInstructions: { type: String, trim: true, maxlength: 1500 },
    additionalInfoMessage: { type: String, trim: true, maxlength: 1000 },
    additionalTestsRequired: { type: Boolean, default: false },
    followUpRecommended: { type: Boolean, default: false },
    sharedWithPatient: { type: Boolean, default: false },
    sharedAt: { type: Date, default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reviewedAt: { type: Date, required: true, default: Date.now },
    medicalRecordIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "MedicalRecord" }],
      default: [],
    },
  },
  { _id: false }
);

const SubmittedReportSchema = new Schema<ITestRequestSubmittedReport>(
  {
    medicalRecordId: {
      type: Schema.Types.ObjectId,
      ref: "MedicalRecord",
      default: null,
    },
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    originalFileName: { type: String, required: true, trim: true, maxlength: 255 },
    mimeType: { type: String, enum: [...MEDICAL_RECORD_MIME_TYPES], required: true },
    fileSize: { type: Number, required: true, min: 1, max: 10 * 1024 * 1024 },
    reportDate: { type: Date, required: true },
    uploadedAt: { type: Date, default: Date.now },
    patientNotes: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const TestRequestSchema = new Schema<ITestRequestDocument>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    primaryDoctorRelationshipId: {
      type: Schema.Types.ObjectId,
      ref: "PrimaryDoctorRelationship",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderGroupId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    testName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    normalizedTestName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    category: {
      type: String,
      enum: [...TEST_REQUEST_CATEGORIES],
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: [...TEST_REQUEST_PRIORITIES],
      default: "routine",
      index: true,
    },
    fastingRequired: {
      type: Boolean,
      default: false,
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    requestedDate: {
      type: Date,
      required: true,
      index: true,
    },
    dueDate: {
      type: Date,
      default: null,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: [...TEST_REQUEST_STATUSES],
      default: "REQUESTED",
      index: true,
    },
    medicalRecordId: {
      type: Schema.Types.ObjectId,
      ref: "MedicalRecord",
      default: null,
      index: true,
    },
    medicalRecordIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "MedicalRecord" }],
      default: [],
    },
    submittedReport: {
      type: SubmittedReportSchema,
      default: null,
    },
    submittedReports: {
      type: [SubmittedReportSchema],
      default: [],
    },
    review: {
      type: ReviewDataSchema,
      default: null,
    },
    reviewHistory: {
      type: [ReviewHistoryEntrySchema],
      default: [],
    },
    cancelReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

TestRequestSchema.index({ patientId: 1, deletedAt: 1, createdAt: -1 });
TestRequestSchema.index({ doctorId: 1, patientId: 1, status: 1, deletedAt: 1 });
TestRequestSchema.index({
  patientId: 1,
  normalizedTestName: 1,
  requestedDate: 1,
  status: 1,
  deletedAt: 1,
});
TestRequestSchema.index(
  { doctorId: 1, patientId: 1, idempotencyKey: 1 },
  { sparse: true }
);

const TestRequestModel = mongoose.model<ITestRequestDocument>(
  "TestRequest",
  TestRequestSchema
);

export default TestRequestModel;
