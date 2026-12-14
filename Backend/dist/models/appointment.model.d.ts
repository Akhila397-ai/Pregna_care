import mongoose, { Document } from "mongoose";
export declare const APPOINTMENT_TYPES: readonly ["consultation", "antenatal_checkup", "follow_up", "emergency", "routine_antenatal_checkup", "pregnancy_follow_up", "report_review", "test_result_consultation", "additional_monitoring", "other"];
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];
export declare const APPOINTMENT_STATUSES: readonly ["pending", "confirmed", "scheduled", "completed", "cancelled", "rescheduled", "rejected"];
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export declare const ACTIVE_BOOKED_APPOINTMENT_STATUSES: readonly AppointmentStatus[];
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
declare const _default: mongoose.Model<IAppointmentDocument, {}, {}, {}, mongoose.Document<unknown, {}, IAppointmentDocument, {}, mongoose.DefaultSchemaOptions> & IAppointmentDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IAppointmentDocument>;
export default _default;
//# sourceMappingURL=appointment.model.d.ts.map