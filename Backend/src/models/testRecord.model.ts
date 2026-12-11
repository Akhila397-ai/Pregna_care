import mongoose, { Schema, Document } from "mongoose";
import {
  MEDICAL_RECORD_MIME_TYPES,
  MedicalRecordMimeType,
  STORAGE_PROVIDERS,
  MedicalRecordStorageProvider,
} from "./medicalRecord.model.js";

export const TEST_TYPES = [
  "blood_test",
  "urine_test",
  "ultrasound_scan",
  "nt_scan",
  "anomaly_scan",
  "growth_scan",
  "gtt",
  "genetic_screening",
  "thyroid_test",
  "other",
] as const;

export type TestType = (typeof TEST_TYPES)[number];

export const TEST_STATUSES = [
  "scheduled",
  "completed",
  "cancelled",
  "results_available",
] as const;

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

const TestReportSchema = new Schema<ITestReport>(
  {
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    originalFileName: { type: String, required: true, trim: true, maxlength: 255 },
    fileKey: { type: String, required: true, trim: true },
    mimeType: { type: String, enum: [...MEDICAL_RECORD_MIME_TYPES], required: true },
    fileSize: { type: Number, required: true, min: 1, max: 10 * 1024 * 1024 },
    storageProvider: { type: String, enum: [...STORAGE_PROVIDERS], required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TestRecordSchema = new Schema<ITestRecordDocument>(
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
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },
    scheduleItemId: {
      type: Schema.Types.ObjectId,
      ref: "ScheduleItem",
      default: null,
    },
    testName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    testType: {
      type: String,
      enum: [...TEST_TYPES],
      required: true,
    },
    testDate: {
      type: Date,
      required: true,
      index: true,
    },
    testTime: {
      type: String,
      trim: true,
    },
    hospitalName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    resultsSummary: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: [...TEST_STATUSES],
      default: "scheduled",
      index: true,
    },
    report: {
      type: TestReportSchema,
      default: null,
    },
    reminder: {
      enabled: { type: Boolean, default: true },
      reminderTime: { type: String, trim: true, default: "08:00" },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

TestRecordSchema.index(
  { patientId: 1, deletedAt: 1, testDate: -1, status: 1 },
  { name: "idx_test_patient_date_status" }
);

TestRecordSchema.index(
  { doctorId: 1, deletedAt: 1, patientId: 1, testDate: -1 },
  { name: "idx_test_doctor_patient_date" }
);

TestRecordSchema.index(
  { deletedAt: 1, status: 1, testDate: -1 },
  { name: "idx_test_status_date" }
);

export default (mongoose.models.TestRecord as mongoose.Model<ITestRecordDocument>) ||
  mongoose.model<ITestRecordDocument>("TestRecord", TestRecordSchema);
