import mongoose, { Schema, Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";

export const CARE_VISIBILITIES = ["private", "shared_with_patient"] as const;

export const CONSULTATION_TYPES = [
  "routine_antenatal",
  "follow_up",
  "report_review",
  "urgent",
  "other",
] as const;

export type ConsultationType = (typeof CONSULTATION_TYPES)[number];

export const CONSULTATION_RECORD_STATUSES = ["draft", "finalized"] as const;

export type ConsultationRecordStatus =
  (typeof CONSULTATION_RECORD_STATUSES)[number];

export const CONSULTATION_AUDIT_ACTIONS = [
  "created",
  "updated",
  "amended",
  "finalized",
  "shared",
] as const;

export type ConsultationAuditAction =
  (typeof CONSULTATION_AUDIT_ACTIONS)[number];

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

const ConsultationAuditSchema = new Schema<IConsultationAuditEntry>(
  {
    action: {
      type: String,
      enum: [...CONSULTATION_AUDIT_ACTIONS],
      required: true,
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    actorName: { type: String, trim: true, maxlength: 160 },
    timestamp: { type: Date, default: Date.now, required: true },
    reason: { type: String, trim: true, maxlength: 500 },
    changedFields: { type: [String], default: [] },
    summarySnapshot: { type: String, trim: true, maxlength: 2500 },
  },
  { _id: false }
);

const ConsultationNoteSchema = new Schema<IConsultationNoteDocument>(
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
    doctorApplicationId: {
      type: Schema.Types.ObjectId,
      ref: "DoctorApplication",
      default: null,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
      index: true,
    },
    consultationDate: {
      type: Date,
      required: true,
    },
    consultationType: {
      type: String,
      enum: [...CONSULTATION_TYPES],
      default: "routine_antenatal",
      required: true,
    },
    pregnancyWeek: {
      type: Number,
      min: 1,
      max: 45,
    },
    trimester: {
      type: Number,
      min: 1,
      max: 3,
    },
    chiefComplaints: {
      type: String,
      trim: true,
      maxlength: 1500,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2500,
    },
    symptomsOrConcerns: {
      type: String,
      trim: true,
      maxlength: 1500,
    },
    relevantMedicalHistory: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    clinicalObservations: {
      type: String,
      trim: true,
      maxlength: 2500,
    },
    examinationFindings: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    assessment: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    diagnosis: {
      type: String,
      trim: true,
      maxlength: 1500,
    },
    treatmentPlan: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    recommendations: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    patientInstructions: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    additionalInstructions: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    followUpRecommended: {
      type: Boolean,
      default: false,
    },
    followUpTimeframe: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    additionalTestsRequired: {
      type: Boolean,
      default: false,
    },
    privateNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: [...CONSULTATION_RECORD_STATUSES],
      default: "draft",
      required: true,
    },
    finalizedAt: {
      type: Date,
      default: null,
    },
    visibility: {
      type: String,
      enum: [...CARE_VISIBILITIES],
      default: "private",
      required: true,
      index: true,
    },
    sharedAt: {
      type: Date,
      default: null,
    },
    sharedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    auditHistory: {
      type: [ConsultationAuditSchema],
      default: [],
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

ConsultationNoteSchema.index({
  patientId: 1,
  visibility: 1,
  deletedAt: 1,
  consultationDate: -1,
});
ConsultationNoteSchema.index({
  doctorId: 1,
  deletedAt: 1,
  consultationDate: -1,
});

export default (mongoose.models
  .ConsultationNote as mongoose.Model<IConsultationNoteDocument>) ||
  mongoose.model<IConsultationNoteDocument>(
    "ConsultationNote",
    ConsultationNoteSchema
  );
