import { AppointmentDTO, VerifiedDoctorDTO } from "./doctor.dto.js";
import { RecordVisibility } from "../models/appointment.model.js";
import { FollowUpStatus } from "../models/followUpRecommendation.model.js";
import { IPrescriptionMedication, PrescriptionStatus } from "../models/prescription.model.js";
import { MedicalRecordMimeType } from "../models/medicalRecord.model.js";
export interface CareDoctorSummaryDTO {
    id: string;
    userId: string;
    name: string;
    fullName: string;
    specialization: string;
    qualification: string;
    experience: number;
    clinicName: string;
    clinicAddress: string;
    profileImage?: string;
    phone?: string;
    availability?: VerifiedDoctorDTO["availability"];
    consultationFee?: number;
    isPrimary: boolean;
    relationshipStatus?: "active" | "pending" | "treating";
    upcomingAppointment?: AppointmentDTO | null;
}
export interface ConsultationNoteDTO {
    id: string;
    patientId: string;
    patientName?: string;
    doctorId: string;
    doctorName?: string;
    doctorSpecialization?: string;
    doctorClinicName?: string;
    appointmentId?: string;
    consultationDate: string;
    summary: string;
    symptomsOrConcerns?: string;
    diagnosis?: string;
    treatmentPlan?: string;
    recommendations?: string;
    patientInstructions?: string;
    privateNotes?: string;
    visibility: RecordVisibility;
    sharedAt?: string;
    sharedBy?: string;
    createdAt: string;
    updatedAt: string;
}
export interface PrescriptionDocumentMetaDTO {
    originalFileName: string;
    mimeType: MedicalRecordMimeType;
    fileSize: number;
    uploadedAt: string;
}
export interface PrescriptionDTO {
    id: string;
    patientId: string;
    patientName?: string;
    doctorId: string;
    doctorName?: string;
    doctorSpecialization?: string;
    doctorClinicName?: string;
    appointmentId?: string;
    consultationNoteId?: string;
    prescriptionDate: string;
    medications: IPrescriptionMedication[];
    generalInstructions?: string;
    status: PrescriptionStatus;
    visibility: RecordVisibility;
    sharedAt?: string;
    sharedBy?: string;
    document?: PrescriptionDocumentMetaDTO | null;
    createdAt: string;
    updatedAt: string;
}
export interface FollowUpRecommendationDTO {
    id: string;
    patientId: string;
    patientName?: string;
    doctorId: string;
    doctorName?: string;
    doctorSpecialization?: string;
    doctorClinicName?: string;
    appointmentId?: string;
    testRecordId?: string;
    testName?: string;
    consultationNoteId?: string;
    scheduleItemId?: string;
    title: string;
    description?: string;
    recommendedDate?: string;
    timeframe?: string;
    status: FollowUpStatus;
    visibility: RecordVisibility;
    sharedAt?: string;
    sharedBy?: string;
    reminder: {
        enabled: boolean;
        reminderTime?: string;
    };
    completedAt?: string;
    cancelledAt?: string;
    createdAt: string;
    updatedAt: string;
}
export type CareHistoryEventType = "consultation_completed" | "consultation_note" | "prescription" | "test_completed" | "test_results" | "follow_up";
export interface CareHistoryItemDTO {
    id: string;
    eventType: CareHistoryEventType;
    title: string;
    date: string;
    providerName: string;
    providerSpecialization?: string;
    description: string;
    status: string;
    sourceId: string;
    linkTarget: "appointments" | "care_consultations" | "care_prescriptions" | "care_follow_ups" | "tests";
}
export interface PatientCareOverviewDTO {
    primaryDoctor: CareDoctorSummaryDTO | null;
    pendingPrimaryDoctor: {
        relationshipId: string;
        doctor: VerifiedDoctorDTO;
        requestedAt: string;
    } | null;
    otherTreatingDoctors: CareDoctorSummaryDTO[];
    upcomingAppointments: AppointmentDTO[];
    consultationNotes: ConsultationNoteDTO[];
    prescriptions: {
        active: PrescriptionDTO[];
        historical: PrescriptionDTO[];
    };
    followUpRecommendations: FollowUpRecommendationDTO[];
    careHistory: CareHistoryItemDTO[];
}
export interface CreateConsultationNoteDTO {
    patientId: string;
    appointmentId?: string;
    consultationDate: string;
    summary: string;
    symptomsOrConcerns?: string;
    diagnosis?: string;
    treatmentPlan?: string;
    recommendations?: string;
    patientInstructions?: string;
    privateNotes?: string;
    visibility?: RecordVisibility;
}
export interface UpdateConsultationNoteDTO {
    appointmentId?: string | null;
    consultationDate?: string;
    summary?: string;
    symptomsOrConcerns?: string | null;
    diagnosis?: string | null;
    treatmentPlan?: string | null;
    recommendations?: string | null;
    patientInstructions?: string | null;
    privateNotes?: string | null;
    visibility?: RecordVisibility;
}
export interface CreatePrescriptionDTO {
    patientId: string;
    appointmentId?: string;
    consultationNoteId?: string;
    prescriptionDate: string;
    medications: IPrescriptionMedication[];
    generalInstructions?: string;
    status?: PrescriptionStatus;
    visibility?: RecordVisibility;
}
export interface UpdatePrescriptionDTO {
    appointmentId?: string | null;
    consultationNoteId?: string | null;
    prescriptionDate?: string;
    medications?: IPrescriptionMedication[];
    generalInstructions?: string | null;
    status?: PrescriptionStatus;
    visibility?: RecordVisibility;
}
export interface CreateFollowUpDTO {
    patientId: string;
    appointmentId?: string;
    testRecordId?: string;
    consultationNoteId?: string;
    title: string;
    description?: string;
    recommendedDate?: string;
    timeframe?: string;
    status?: FollowUpStatus;
    visibility?: RecordVisibility;
    reminder?: {
        enabled: boolean;
        reminderTime?: string;
    };
}
export interface UpdateFollowUpDTO {
    appointmentId?: string | null;
    testRecordId?: string | null;
    consultationNoteId?: string | null;
    title?: string;
    description?: string | null;
    recommendedDate?: string | null;
    timeframe?: string | null;
    status?: FollowUpStatus;
    visibility?: RecordVisibility;
    reminder?: {
        enabled: boolean;
        reminderTime?: string;
    };
}
//# sourceMappingURL=care.dto.d.ts.map