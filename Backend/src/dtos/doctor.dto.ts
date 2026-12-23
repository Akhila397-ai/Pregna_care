import { DoctorStatus, Availability } from "../types/doctor.js";
import {
    AppointmentInitiator,
    AppointmentStatus,
    AppointmentType,
    ConsultationMode,
    IAppointmentRescheduleEntry,
    RecordVisibility,
} from "../models/appointment.model.js";
import type { PaginatedMedicalRecordsDTO } from "./medicalRecord.dto.js";
import type {
    ConsultationNoteDTO,
    FollowUpRecommendationDTO,
    PrescriptionDTO,
} from "./care.dto.js";


export interface DoctorApplyDTO {
    fullName: string;
    specialization:  string;
    qualification:   string;
    experience:      number;
    registrationNumber:  string;
    consultationFee: number;
    clinicName: string;
    clinicAddress: string;
    availability: {
        days:  string[];
        startTime: string;
        endTime:  string;
    };
}

export interface DoctorApplicationDTO {
    id:  string;
    userId: string;
    fullName: string;
    specialization: string;
    qualification: string;
    experience: number;
    registrationNumber: string;
    consultationFee: number;
    clinicName: string;
    clinicAddress: string;
    bio?: string;
    profileImage: string;
    availability: Availability;
    degreeCertificateUrl?:       string;
    registrationCertificateUrl?: string;
    governmentIdUrl?:            string;
    status:  DoctorStatus;
    verificationRemarks?: string;
    verifiedBy?:          string;
    verifiedAt?:          Date;

    createdAt?: Date;
}
export interface RejectDoctorDTO {
    rejectionReason:  string;
}

export interface UpdateDoctorProfileDTO {
    fullName: string;
    specialization: string;
    qualification: string;
    experience: number;
    bio?: string;
    consultationFee: number;
    clinicName: string;
    clinicAddress: string;
    phone?: string;
    availability: Availability;
}

export interface AvailabilityConflictItemDTO {
    appointmentId: string;
    patientName?: string;
    appointmentDate: Date;
    timeSlot: string;
    status: AppointmentStatus;
}

export interface UpdateDoctorProfileResponseDTO {
    dashboard: DoctorDashboardDTO;
    conflictingAppointments: AvailabilityConflictItemDTO[];
}

export interface DoctorDashboardDTO {
  application:        DoctorApplicationDTO;
  name:               string;    // ← from User
  email:              string;
  phone?:             string;
  imageUrl?:          string;
}
export interface DoctorProfileDTO {
    id: string;
    userId: string;
    applicationId: string;
    fullName: string;
    email: string;
    phone: string;
    specialiazation: string;
    qualification: string;
    experience: number;
    registrationNumber: string;
    consultationFee: number;
    clinicName:  string;
    clinicAddress: string;
    profileImage: string;
    documents: string[];
    availability: Availability;
    isActive: boolean;
    createdAt?:  Date;
}

export interface DoctorApplyResponseDTO {
    message: string;
    application: DoctorApplicationDTO
}

export interface DoctorStatusResponseDTO {
    status:   DoctorStatus;
    application: DoctorApplicationDTO;
    name: string;
    verificationRemarks?: string;
}

export interface VerifiedDoctorDTO {
    id: string;
    userId: string;
    name: string;
    fullName: string;
    specialization: string;
    qualification: string;
    experience: number;
    registrationNumber: string;
    consultationFee: number;
    clinicName: string;
    clinicAddress: string;
    bio?: string;
    profileImage?: string;
    availability: Availability;
    isVerified: boolean;
    phone?: string;
}

export interface GetVerifiedDoctorsResponseDTO {
    doctors: VerifiedDoctorDTO[];
    total: number;
}

export interface BookAppointmentDTO {
    doctorId?: string;
    appointmentDate: string;
    timeSlot: string;
    appointmentType?: AppointmentType;
    consultationMode?: ConsultationMode;
    reason?: string;
}

export interface DoctorScheduleAppointmentDTO {
    patientId: string;
    appointmentDate: string;
    timeSlot: string;
    appointmentType: AppointmentType;
    consultationMode?: ConsultationMode;
    reason?: string;
    followUpInstructions?: string;
    recommendedTestsOrReports?: string;
    additionalNotes?: string;
    recommendedNextVisitDate?: string | null;
}

export interface RespondAppointmentRequestDTO {
    action: 'accept' | 'reject';
    rejectionReason?: string;
}

export interface RescheduleAppointmentDTO {
    appointmentDate: string;
    timeSlot: string;
    consultationMode?: ConsultationMode;
    reason?: string;
    followUpInstructions?: string;
    recommendedTestsOrReports?: string;
    additionalNotes?: string;
}

export interface CompleteAppointmentDTO {
    consultationNotes?: string;
    prescription?: string;
    consultationVisibility?: RecordVisibility;
    prescriptionVisibility?: RecordVisibility;
}

export interface CancelAppointmentDTO {
    cancelReason?: string;
}

export interface AppointmentDTO {
    id: string;
    patientId: string;
    doctorId: string;
    doctorApplicationId: string;
    primaryDoctorRelationshipId?: string;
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
    patientName?: string;
    patientEmail?: string;
    patientPhone?: string;
    patientOnboardingType?: string;
    patientPregnancyWeek?: number;
    patientTrimester?: number;
    doctorName?: string;
    doctorSpecialization?: string;
    doctorClinicName?: string;
    doctorClinicAddress?: string;
    doctorProfileImage?: string;
    doctor?: VerifiedDoctorDTO;
    patient?: {
        id: string;
        name: string;
        email: string;
        phone?: string;
        fullName?: string;
        onboardingType?: string;
        lmpDate?: Date;
    };
    createdAt: Date;
}

export interface RequestPrimaryDoctorDTO {
    doctorId: string;
    sharePregnancyDetails?: boolean;
    shareMedicalRecordsConsent?: boolean;
}

export interface UpdatePrimaryDoctorConsentDTO {
    sharePregnancyDetails?: boolean;
    shareMedicalRecordsConsent?: boolean;
}

export interface RespondPrimaryDoctorRequestDTO {
    action: 'accept' | 'decline';
    reason?: string;
}

export interface PrimaryDoctorRelationshipDTO {
    id: string;
    patientId: string;
    doctorId: string;
    status: 'pending' | 'active' | 'declined' | 'cancelled' | 'ended';
    requestedAt: Date;
    respondedAt?: Date;
    endedAt?: Date;
    rejectionReason?: string;
    sharePregnancyDetails: boolean;
    shareMedicalRecordsConsent: boolean;
    patientName?: string;
    patientEmail?: string;
    patientPhone?: string;
    patientOnboardingType?: string;
    patientPregnancyWeek?: number;
    patientPregnancyDay?: number;
    patientTrimester?: number;
    patientEdd?: Date;
    doctorName?: string;
    doctorSpecialization?: string;
    doctorQualification?: string;
    doctorClinicName?: string;
    doctorClinicAddress?: string;
    doctorProfileImage?: string;
    doctor?: VerifiedDoctorDTO;
    patient?: {
        id: string;
        name: string;
        email?: string;
        phone?: string;
        fullName?: string;
        onboardingType?: string;
        lmpDate?: Date;
    };
    history?: {
        event: string;
        timestamp: Date;
        note?: string;
    }[];
}

export interface PatientPrimaryDoctorStatusDTO {
    status: 'none' | 'pending' | 'active';
    hasPrimaryDoctor: boolean;
    hasPendingRequest: boolean;
    primaryDoctor?: VerifiedDoctorDTO;
    pendingDoctor?: VerifiedDoctorDTO;
    pendingRequest?: {
        id: string;
        doctor: VerifiedDoctorDTO;
        requestedAt: Date;
    };
    relationship?: PrimaryDoctorRelationshipDTO;
    latestRelationshipStatus?: 'pending' | 'active' | 'declined' | 'cancelled' | 'ended';
    latestRelationship?: PrimaryDoctorRelationshipDTO;
    relationshipHistory?: PrimaryDoctorRelationshipDTO[];
    relationshipId?: string;
}

export interface SubmitDoctorReportDTO {
    doctorId: string;
    appointmentId?: string;
    reason: 'unprofessional_behavior' | 'missed_appointment' | 'incorrect_prescription' | 'billing_issue' | 'other';
    description: string;
}

export interface DoctorReportDTO {
    id: string;
    patientId: string;
    doctorId: string;
    appointmentId?: string;
    reason: string;
    description: string;
    status: 'submitted' | 'under_investigation' | 'resolved';
    adminRemarks?: string;
    patientName?: string;
    patientEmail?: string;
    doctorName?: string;
    doctorEmail?: string;
    appointmentDate?: string;
    appointmentTimeSlot?: string;
    appointmentStatus?: string;
    resolvedAt?: Date;
    resolvedBy?: string;
    createdAt: Date;
    updatedAt?: Date;
}

export interface AdminDoctorReportFilterQueryDTO {
    page: number;
    limit: number;
    search?: string;
    status?: 'submitted' | 'under_investigation' | 'resolved';
    reason?: 'unprofessional_behavior' | 'missed_appointment' | 'incorrect_prescription' | 'billing_issue' | 'other';
    sort: 'newest' | 'oldest';
}

export interface AdminDoctorReportSummaryCountsDTO {
    total: number;
    submitted: number;
    underInvestigation: number;
    resolved: number;
}

export interface AdminDoctorReportsOverviewDTO {
    totalReports: number;
    submittedCount: number;
    underInvestigationCount: number;
    resolvedCount: number;
    byReason: Array<{
        reason: string;
        count: number;
    }>;
    trends: Array<{
        dateKey: string;
        label: string;
        count: number;
    }>;
}

export interface PaginatedDoctorReportsDTO {
    items: DoctorReportDTO[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
    summary: AdminDoctorReportSummaryCountsDTO;
}

// ── Patient-Wise Doctor Dashboard DTOs ──────────

export type DoctorPatientLatestReportStatus =
    | 'none'
    | 'consent_required'
    | 'pending_review'
    | 'results_available'
    | 'uploaded';

export interface DoctorPatientSummaryDTO {
    patientId: string;
    relationshipId: string;
    name: string;
    fullName?: string;
    email?: string;
    phone?: string;
    profileImage?: string;
    onboardingType?: string;
    relationshipStatus: 'active';
    connectedAt?: Date;
    sharePregnancyDetails: boolean;
    shareMedicalRecordsConsent: boolean;
    pregnancyWeek?: number;
    pregnancyDay?: number;
    trimester?: number;
    lmpDate?: Date;
    edd?: Date;
    lastConsultationDate?: Date | null;
    nextAppointment?: {
        id: string;
        appointmentDate: Date;
        timeSlot: string;
        appointmentType?: AppointmentType;
        consultationMode?: ConsultationMode;
        status?: AppointmentStatus;
    } | null;
    pendingInvestigationsCount: number;
    latestReportStatus: DoctorPatientLatestReportStatus;
    latestReportLabel?: string;
    latestReportDate?: Date | null;
}

export interface DoctorPatientsQueryDTO {
    page: number;
    limit: number;
    search?: string;
    trimester: 'all' | '1' | '2' | '3' | 'unknown';
}

export interface PaginatedDoctorPatientsDTO {
    items: DoctorPatientSummaryDTO[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
    trimesterCounts: {
        all: number;
        trimester1: number;
        trimester2: number;
        trimester3: number;
    };
}

export interface DoctorPatientProfileOverviewDTO {
    patient: DoctorPatientSummaryDTO & {
        cycleLength?: number;
        periodLength?: number;
        emergencyContactsCount: number;
        joinedAt?: Date;
    };
    stats: {
        totalAppointments: number;
        upcomingAppointments: number;
        completedConsultations: number;
        pendingTests: number;
        completedTests: number;
        sharedMedicalRecords: number;
        activePrescriptions: number;
        openFollowUps: number;
    };
}

export interface DoctorPatientMedicalRecordsResponseDTO {
    consentGranted: boolean;
    records: PaginatedMedicalRecordsDTO | null;
}

export interface DoctorPatientConsultationsResponseDTO {
    appointmentConsultations: AppointmentDTO[];
    consultationNotes: ConsultationNoteDTO[];
    prescriptions: PrescriptionDTO[];
    followUpRecommendations: FollowUpRecommendationDTO[];
}

export type DoctorPatientTimelineEventType =
    | 'relationship'
    | 'appointment'
    | 'consultation'
    | 'test_ordered'
    | 'test_report'
    | 'test_results'
    | 'medical_record'
    | 'prescription'
    | 'follow_up';

export interface DoctorPatientCareTimelineItemDTO {
    id: string;
    eventType: DoctorPatientTimelineEventType;
    title: string;
    description: string;
    date: string;
    status: string;
    actorName?: string;
    sourceId: string;
}