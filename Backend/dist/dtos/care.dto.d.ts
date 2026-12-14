import { AppointmentDTO, VerifiedDoctorDTO } from "./doctor.dto.js";
import { RecordVisibility } from "../models/appointment.model.js";
import { ConsultationAuditAction, ConsultationRecordStatus, ConsultationType } from "../models/consultationNote.model.js";
import { FollowUpStatus } from "../models/followUpRecommendation.model.js";
import { MealTiming, MedicationRoute, MedicationStatus, PrescriptionAuditAction, PrescriptionStatus } from "../models/prescription.model.js";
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
export interface ConsultationAuditEntryDTO {
    action: ConsultationAuditAction;
    actorId: string;
    actorName?: string;
    timestamp: string;
    reason?: string;
    changedFields?: string[];
    summarySnapshot?: string;
}
export interface ConsultationNoteDTO {
    id: string;
    patientId: string;
    patientName?: string;
    doctorId: string;
    doctorName?: string;
    doctorSpecialization?: string;
    doctorQualification?: string;
    doctorRegistrationNumber?: string;
    doctorClinicName?: string;
    doctorClinicAddress?: string;
    appointmentId?: string;
    consultationDate: string;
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
    finalizedAt?: string;
    visibility: RecordVisibility;
    sharedAt?: string;
    sharedBy?: string;
    auditHistory?: ConsultationAuditEntryDTO[];
    createdAt: string;
    updatedAt: string;
}
export interface PrescriptionMedicationDTO {
    medicationName: string;
    dosage: string;
    frequency: string;
    route?: MedicationRoute;
    duration: string;
    startDate?: string;
    endDate?: string;
    mealTiming?: MealTiming;
    instructions?: string;
    status?: MedicationStatus;
    discontinuedAt?: string;
    discontinuedBy?: string;
    discontinueReason?: string;
}
export interface PrescriptionAuditEntryDTO {
    action: PrescriptionAuditAction;
    actorId: string;
    actorName?: string;
    timestamp: string;
    reason?: string;
    changedFields?: string[];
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
    doctorQualification?: string;
    doctorRegistrationNumber?: string;
    doctorClinicName?: string;
    doctorClinicAddress?: string;
    appointmentId?: string;
    consultationNoteId?: string;
    prescriptionDate: string;
    medications: PrescriptionMedicationDTO[];
    generalInstructions?: string;
    status: PrescriptionStatus;
    doctorVerified: boolean;
    verifiedAt?: string;
    discontinueReason?: string;
    discontinuedAt?: string;
    visibility: RecordVisibility;
    sharedAt?: string;
    sharedBy?: string;
    document?: PrescriptionDocumentMetaDTO | null;
    hasGeneratedPdf: boolean;
    auditHistory?: PrescriptionAuditEntryDTO[];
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
export declare const CARE_TIMELINE_CATEGORIES: readonly ["all", "appointments", "consultations", "tests", "medical_reports", "prescriptions", "relationships", "pregnancy_milestones"];
export type CareTimelineCategoryFilter = (typeof CARE_TIMELINE_CATEGORIES)[number];
export type CareTimelineEventCategory = Exclude<CareTimelineCategoryFilter, "all">;
export type CareTimelineEventType = "relationship_established" | "relationship_ended" | "relationship_changed" | "appointment_booked" | "appointment_confirmed" | "appointment_completed" | "appointment_cancelled" | "appointment_rescheduled" | "consultation_completed" | "test_requested" | "report_uploaded" | "report_reviewed" | "feedback_shared" | "prescription_created" | "prescription_updated" | "prescription_discontinued" | "follow_up_recommended" | "follow_up_scheduled" | "pregnancy_milestone";
export type CareTimelineSourceModule = "primary_doctor" | "appointment" | "consultation" | "test_request" | "test_record" | "medical_record" | "prescription" | "follow_up" | "pregnancy_tracking";
export type CareTimelineLinkTarget = "appointments" | "consultations" | "tests" | "records" | "prescriptions" | "doctors" | "pregnancy";
export interface CareTimelineEventDTO {
    id: string;
    patientId: string;
    eventType: CareTimelineEventType;
    category: CareTimelineEventCategory;
    title: string;
    description: string;
    timestamp: string;
    sourceId: string;
    sourceModule: CareTimelineSourceModule;
    doctorId?: string;
    doctorName?: string;
    doctorSpecialization?: string;
    status: string;
    isUpcoming: boolean;
    visibility: "shared_with_patient" | "private" | "patient_owned";
    linkTarget?: CareTimelineLinkTarget;
    relatedIds?: {
        appointmentId?: string;
        consultationNoteId?: string;
        testRequestId?: string;
        testRecordId?: string;
        medicalRecordId?: string;
        prescriptionId?: string;
        followUpId?: string;
    };
    details?: Array<{
        label: string;
        value: string;
    }>;
}
export interface CareTimelineQueryDTO {
    category: CareTimelineCategoryFilter;
    sort: "newest" | "oldest";
    startDate?: string;
    endDate?: string;
    page: number;
    limit: number;
}
export interface CareTimelinePregnancySummaryDTO {
    shared: boolean;
    lmpDate?: string;
    estimatedDueDate?: string;
    weeks?: number;
    days?: number;
    formattedAge?: string;
    trimester?: number;
    daysRemaining?: number;
    progressPercent?: number;
    babySize?: string;
}
export interface CareTimelineResponseDTO {
    items: CareTimelineEventDTO[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
    countsByCategory: Record<CareTimelineCategoryFilter, number>;
    pregnancySummary: CareTimelinePregnancySummaryDTO;
}
export interface CreateConsultationNoteDTO {
    patientId: string;
    appointmentId?: string;
    consultationDate: string;
    consultationType?: ConsultationType;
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
    followUpRecommended?: boolean;
    followUpTimeframe?: string;
    additionalTestsRequired?: boolean;
    privateNotes?: string;
    status?: ConsultationRecordStatus;
    visibility?: RecordVisibility;
}
export interface UpdateConsultationNoteDTO {
    appointmentId?: string | null;
    consultationDate?: string;
    consultationType?: ConsultationType;
    pregnancyWeek?: number | null;
    trimester?: number | null;
    chiefComplaints?: string | null;
    summary?: string;
    symptomsOrConcerns?: string | null;
    relevantMedicalHistory?: string | null;
    clinicalObservations?: string | null;
    examinationFindings?: string | null;
    assessment?: string | null;
    diagnosis?: string | null;
    treatmentPlan?: string | null;
    recommendations?: string | null;
    patientInstructions?: string | null;
    additionalInstructions?: string | null;
    followUpRecommended?: boolean;
    followUpTimeframe?: string | null;
    additionalTestsRequired?: boolean;
    privateNotes?: string | null;
    status?: ConsultationRecordStatus;
    visibility?: RecordVisibility;
    amendmentReason?: string;
}
export interface PrescriptionMedicationInputDTO {
    medicationName: string;
    dosage: string;
    frequency: string;
    route?: MedicationRoute;
    duration: string;
    startDate?: string;
    endDate?: string;
    mealTiming?: MealTiming;
    instructions?: string;
    status?: MedicationStatus;
}
export interface CreatePrescriptionDTO {
    patientId: string;
    appointmentId?: string;
    consultationNoteId?: string;
    prescriptionDate: string;
    medications: PrescriptionMedicationInputDTO[];
    generalInstructions?: string;
    status?: PrescriptionStatus;
    visibility?: RecordVisibility;
    doctorVerified?: boolean;
}
export interface UpdatePrescriptionDTO {
    appointmentId?: string | null;
    consultationNoteId?: string | null;
    prescriptionDate?: string;
    medications?: PrescriptionMedicationInputDTO[];
    generalInstructions?: string | null;
    status?: PrescriptionStatus;
    visibility?: RecordVisibility;
    doctorVerified?: boolean;
    amendmentReason?: string;
}
export interface DiscontinuePrescriptionDTO {
    medicationIndex?: number;
    reason: string;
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