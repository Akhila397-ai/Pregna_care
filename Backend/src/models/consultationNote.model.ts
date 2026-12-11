import mongoose, { Schema, Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";

export const CARE_VISIBILITIES = ["private", "shared_with_patient"] as const;

export interface IConsultationNoteDocument extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  doctorApplicationId?: mongoose.Types.ObjectId | null;
  appointmentId?: mongoose.Types.ObjectId | null;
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
  sharedBy?: mongoose.Types.ObjectId | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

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
    privateNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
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
