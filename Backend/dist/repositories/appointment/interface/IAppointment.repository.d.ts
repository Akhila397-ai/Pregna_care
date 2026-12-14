import { Types } from "mongoose";
import { AppointmentInitiator, AppointmentStatus, AppointmentType, ConsultationMode, IAppointmentDocument, IAppointmentRescheduleEntry, RecordVisibility } from "../../../models/appointment.model.js";
export interface CreateAppointmentData {
    patientId: Types.ObjectId | string;
    doctorId: Types.ObjectId | string;
    doctorApplicationId: Types.ObjectId | string;
    primaryDoctorRelationshipId?: Types.ObjectId | string | null;
    appointmentDate: Date;
    timeSlot: string;
    appointmentType?: AppointmentType;
    consultationMode?: ConsultationMode;
    status?: AppointmentStatus;
    initiatedBy?: AppointmentInitiator;
    reason?: string;
    followUpInstructions?: string;
    recommendedTestsOrReports?: string;
    additionalNotes?: string;
    recommendedNextVisitDate?: Date | null;
    respondedAt?: Date | null;
}
export interface RescheduleAppointmentRepoData {
    appointmentDate: Date;
    timeSlot: string;
    consultationMode?: ConsultationMode;
    reason?: string;
    followUpInstructions?: string;
    recommendedTestsOrReports?: string;
    additionalNotes?: string;
    rescheduledAt: Date;
    historyEntry: IAppointmentRescheduleEntry;
}
export interface IAppointmentRepository {
    createAppointment(data: CreateAppointmentData): Promise<IAppointmentDocument>;
    findPatientAppointments(patientId: string): Promise<IAppointmentDocument[]>;
    findDoctorAppointments(doctorId: string): Promise<IAppointmentDocument[]>;
    findAppointmentById(appointmentId: string): Promise<IAppointmentDocument | null>;
    isSlotBooked(doctorId: string, appointmentDate: Date, timeSlot: string, excludeAppointmentId?: string): Promise<boolean>;
    respondToRequest(appointmentId: string, data: {
        status: 'confirmed' | 'rejected';
        respondedAt: Date;
        rejectionReason?: string;
    }): Promise<IAppointmentDocument | null>;
    rescheduleAppointment(appointmentId: string, data: RescheduleAppointmentRepoData): Promise<IAppointmentDocument | null>;
    completeAppointment(appointmentId: string, consultationNotes?: string, prescription?: string, consultationVisibility?: RecordVisibility, prescriptionVisibility?: RecordVisibility): Promise<IAppointmentDocument | null>;
    cancelAppointment(appointmentId: string, cancelReason?: string, cancelledBy?: 'patient' | 'doctor' | 'admin'): Promise<IAppointmentDocument | null>;
}
//# sourceMappingURL=IAppointment.repository.d.ts.map