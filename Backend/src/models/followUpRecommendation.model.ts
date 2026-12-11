import mongoose, { Schema, Document } from "mongoose";
import { RecordVisibility } from "./appointment.model.js";
import { CARE_VISIBILITIES } from "./consultationNote.model.js";

export const FOLLOW_UP_STATUSES = [
  "pending",
  "scheduled",
  "completed",
  "cancelled",
] as const;

export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];

export interface IFollowUpRecommendationDocument extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  doctorApplicationId?: mongoose.Types.ObjectId | null;
  appointmentId?: mongoose.Types.ObjectId | null;
  testRecordId?: mongoose.Types.ObjectId | null;
  consultationNoteId?: mongoose.Types.ObjectId | null;
  scheduleItemId?: mongoose.Types.ObjectId | null;
  title: string;
  description?: string;
  recommendedDate?: Date | null;
  timeframe?: string;
  status: FollowUpStatus;
  visibility: RecordVisibility;
  sharedAt?: Date | null;
  sharedBy?: mongoose.Types.ObjectId | null;
  reminder: {
    enabled: boolean;
    reminderTime?: string;
  };
  completedAt?: Date | null;
  cancelledAt?: Date | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const FollowUpRecommendationSchema =
  new Schema<IFollowUpRecommendationDocument>(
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
      },
      testRecordId: {
        type: Schema.Types.ObjectId,
        ref: "TestRecord",
        default: null,
      },
      consultationNoteId: {
        type: Schema.Types.ObjectId,
        ref: "ConsultationNote",
        default: null,
      },
      scheduleItemId: {
        type: Schema.Types.ObjectId,
        ref: "ScheduleItem",
        default: null,
        index: true,
      },
      title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 160,
      },
      description: {
        type: String,
        trim: true,
        maxlength: 1500,
      },
      recommendedDate: {
        type: Date,
        default: null,
      },
      timeframe: {
        type: String,
        trim: true,
        maxlength: 120,
      },
      status: {
        type: String,
        enum: [...FOLLOW_UP_STATUSES],
        default: "pending",
        required: true,
        index: true,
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
      reminder: {
        enabled: {
          type: Boolean,
          default: false,
        },
        reminderTime: {
          type: String,
        },
      },
      completedAt: {
        type: Date,
        default: null,
      },
      cancelledAt: {
        type: Date,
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

FollowUpRecommendationSchema.index({
  patientId: 1,
  visibility: 1,
  deletedAt: 1,
  recommendedDate: 1,
});
FollowUpRecommendationSchema.index({
  doctorId: 1,
  deletedAt: 1,
  createdAt: -1,
});

export default (mongoose.models
  .FollowUpRecommendation as mongoose.Model<IFollowUpRecommendationDocument>) ||
  mongoose.model<IFollowUpRecommendationDocument>(
    "FollowUpRecommendation",
    FollowUpRecommendationSchema
  );
