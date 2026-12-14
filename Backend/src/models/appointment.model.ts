import mongoose, { Schema, Document } from "mongoose";

export const APPOINTMENT_TYPES = [
  'consultation',
  'antenatal_checkup',
  'follow_up',
  'emergency',
  'routine_antenatal_checkup',
  'pregnancy_follow_up',
  'report_review',
  'test_result_consultation',
  'additional_monitoring',
  'other',
] as const;

export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'scheduled',
  'completed',
  'cancelled',
  'rescheduled',
  'rejected',
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const ACTIVE_BOOKED_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'scheduled',
  'confirmed',
  'rescheduled',
];

export type AppointmentInitiator = 'doctor' | 'patient';

export type ConsultationMode = 'in_person' | 'online';

export type RecordVisibility = 'private' | 'shared_with_patient';

export interface IAppointmentRescheduleEntry {
  previousAppointmentDate: Date;
  previousTimeSlot: string;
  previousConsultationMode?: ConsultationMode;
  reason?: string;
  changedBy: AppointmentInitiator;
  changedAt: Date;
}

export interface IAppointmentDocument extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  doctorApplicationId: mongoose.Types.ObjectId;
  primaryDoctorRelationshipId?: mongoose.Types.ObjectId | null;
  appointmentDate: Date;
  timeSlot: string;
  appointmentType?: AppointmentType;
  consultationMode?: ConsultationMode;
  status: AppointmentStatus;
  initiatedBy?: AppointmentInitiator;
  reason?: string;
  followUpInstructions?: string;
  recommendedTestsOrReports?: string;
  additionalNotes?: string;
  recommendedNextVisitDate?: Date | null;
  consultationNotes?: string;
  consultationVisibility?: RecordVisibility;
  prescription?: string;
  prescriptionVisibility?: RecordVisibility;
  respondedAt?: Date | null;
  rejectionReason?: string;
  rescheduledAt?: Date | null;
  rescheduleHistory?: IAppointmentRescheduleEntry[];
  completedAt?: Date;
  cancelledAt?: Date;
  cancelledBy?: 'patient' | 'doctor' | 'admin';
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RescheduleHistorySchema = new Schema<IAppointmentRescheduleEntry>(
  {
    previousAppointmentDate: { type: Date, required: true },
    previousTimeSlot: { type: String, required: true, trim: true },
    previousConsultationMode: { type: String, enum: ['in_person', 'online'] },
    reason: { type: String, trim: true },
    changedBy: { type: String, enum: ['doctor', 'patient'], required: true },
    changedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const AppointmentSchema = new Schema<IAppointmentDocument>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctorApplicationId: {
      type: Schema.Types.ObjectId,
      ref: 'DoctorApplication',
      required: true,
    },
    primaryDoctorRelationshipId: {
      type: Schema.Types.ObjectId,
      ref: 'PrimaryDoctorRelationship',
      default: null,
    },
    appointmentDate: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    appointmentType: {
      type: String,
      enum: [...APPOINTMENT_TYPES],
      default: 'consultation',
    },
    consultationMode: {
      type: String,
      enum: ['in_person', 'online'],
      default: 'in_person',
    },
    status: {
      type: String,
      enum: [...APPOINTMENT_STATUSES],
      default: 'pending',
      index: true,
    },
    initiatedBy: {
      type: String,
      enum: ['doctor', 'patient'],
      default: 'patient',
    },
    reason: {
      type: String,
      trim: true,
    },
    followUpInstructions: {
      type: String,
      trim: true,
    },
    recommendedTestsOrReports: {
      type: String,
      trim: true,
    },
    additionalNotes: {
      type: String,
      trim: true,
    },
    recommendedNextVisitDate: {
      type: Date,
      default: null,
    },
    consultationNotes: {
      type: String,
      trim: true,
    },
    consultationVisibility: {
      type: String,
      enum: ['private', 'shared_with_patient'],
    },
    prescription: {
      type: String,
      trim: true,
    },
    prescriptionVisibility: {
      type: String,
      enum: ['private', 'shared_with_patient'],
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    rescheduledAt: {
      type: Date,
      default: null,
    },
    rescheduleHistory: {
      type: [RescheduleHistorySchema],
      default: [],
    },
    completedAt: {
      type: Date,
    },
    cancelledAt: {
      type: Date,
    },
    cancelledBy: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
    },
    cancelReason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Prevent double bookings for same doctor on same date & time slot for active confirmed/scheduled/rescheduled appointments
AppointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['scheduled', 'confirmed', 'rescheduled'] },
    },
  }
);

export default (mongoose.models.Appointment as mongoose.Model<IAppointmentDocument>) ||
  mongoose.model<IAppointmentDocument>('Appointment', AppointmentSchema);
