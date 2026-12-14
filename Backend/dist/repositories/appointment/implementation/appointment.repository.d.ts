import { IAppointmentDocument, RecordVisibility } from "../../../models/appointment.model.js";
import { CreateAppointmentData, IAppointmentRepository, RescheduleAppointmentRepoData } from "../interface/IAppointment.repository.js";
export declare class AppointmentRepository implements IAppointmentRepository {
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
//# sourceMappingURL=appointment.repository.d.ts.map