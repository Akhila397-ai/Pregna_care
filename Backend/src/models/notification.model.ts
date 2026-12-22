import mongoose, { Schema, Document } from "mongoose";

export const NOTIFICATION_TYPES = [
  "TEST_REQUESTED",
  "TEST_REPORT_SUBMITTED",
  "REPORT_REVIEWED",
  "ADDITIONAL_INFO_REQUIRED",
  "APPOINTMENT_SCHEDULED",
  "APPOINTMENT_UPDATED",
  "CONSULTATION_SHARED",
  "PRESCRIPTION_SHARED",
  "FOLLOW_UP_RECOMMENDED",
  "PRIMARY_DOCTOR_REQUEST",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface INotificationDocument extends Document {
  userId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  url: string;
  metadata?: {
    testRequestId?: string;
    appointmentId?: string;
    consultationNoteId?: string;
    prescriptionId?: string;
    patientId?: string;
    doctorId?: string;
    primaryRequestId?: string;
  };
  isRead: boolean;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotificationDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [...NOTIFICATION_TYPES],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    url: {
      type: String,
      trim: true,
      default: "/dashboard/notifications",
    },
    metadata: {
      testRequestId: { type: String, trim: true },
      appointmentId: { type: String, trim: true },
      consultationNoteId: { type: String, trim: true },
      prescriptionId: { type: String, trim: true },
      patientId: { type: String, trim: true },
      doctorId: { type: String, trim: true },
      primaryRequestId: { type: String, trim: true },
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

const NotificationModel =
  (mongoose.models.Notification as mongoose.Model<INotificationDocument>) ||
  mongoose.model<INotificationDocument>("Notification", NotificationSchema);

export default NotificationModel;
