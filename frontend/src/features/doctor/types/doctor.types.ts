export interface Availability {
  days: string[];
  startTime: string;
  endTime: string;
}






//DTOs
export interface DoctorApplyRequest {
  specialization: string;
  qualification: string;
  experience: number;
  registrationNumber: string;
  consultationFee: number;
  clinicName: string;
  clinicAddress: string;
  availability: Availability;
}


//Response
export type DoctorStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'more_documents_required';

export interface DoctorApplicationResponse {
  id: string;
  userId: string;
  fullName: string;
  specialization: string;
  qualification: string;
  experience: number;
  bio?: string;
  registrationNumber: string;
  consultationFee: number;
  clinicName: string;
  clinicAddress: string;
  profileImage?: string;
  availability: Availability;
  degreeCertificateUrl?: string;
  registrationCertificateUrl?: string;
  governmentIdUrl?: string;
  status: DoctorStatus;
  verificationRemarks?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt?: string;
}
export interface DoctorDashboardResponse {
  application: DoctorApplicationResponse;
  name: string;
  email: string;
  phone?: string;
  imageUrl?: string;
}

export interface DoctorProfileResponse {
  id: string;
  userId: string;
  applicationId: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  qualification: string;
  experience: number;
  registrationNumber: string;
  consultationFee: number;
  clinicName: string;
  clinicAddress: string;
  profileImage: string;
  documents: string[];
  availability: Availability;
  isActive: boolean;
  createdAt?: string
}

export interface DoctorApplyResponse {
  message: string;
  application: DoctorApplicationResponse;
}

export interface DoctorStatusResponse {
  status: DoctorStatus;
  application: DoctorApplicationResponse;
  name: string;
  verificationRemarks?: string;
}

export interface DoctorResubmitDocumentsFormData {
  profileImage?: File | null;
  degreeCertificate?: File | null;
  registrationCertificate?: File | null;
  governmentId?: File | null;
}

export interface DoctorApplyFormData {
  fullName: string;
  specialization: string;
  qualification: string;
  experience: number;
  registrationNumber: string;
  consultationFee: number;
  clinicName: string;
  clinicAddress: string;
  availability: Availability;
  degreeCertificate: File | null;
  registrationCertificate: File | null;
  governmentId: File | null;
  profileImage: File | null;
}

export interface VerifiedDoctor {
  id: string;
  userId: string;
  name: string;
  fullName: string;
  specialization: string;
  qualification: string;
  experience: number;
  bio?: string;
  registrationNumber: string;
  consultationFee: number;
  clinicName: string;
  clinicAddress: string;
  profileImage?: string;
  availability: Availability;
  isVerified: boolean;
  phone?: string;
}

export interface GetVerifiedDoctorsResponse {
  doctors: VerifiedDoctor[];
  total: number;
}

export interface UpdateDoctorProfilePayload {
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
  profileImage?: File | null;
}

export interface AvailabilityConflictItem {
  appointmentId: string;
  patientName?: string;
  appointmentDate: string;
  timeSlot: string;
  status: AppointmentStatus;
}

export interface UpdateDoctorProfileResponse {
  success: boolean;
  message: string;
  data: DoctorDashboardResponse;
  conflictingAppointments: AvailabilityConflictItem[];
}

// ── Appointments ─────────────────────────────
export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'rescheduled'
  | 'rejected'
  | 'no_show';

export type AppointmentType =
  | 'consultation'
  | 'antenatal_checkup'
  | 'follow_up'
  | 'emergency'
  | 'routine_antenatal_checkup'
  | 'pregnancy_follow_up'
  | 'report_review'
  | 'test_result_consultation'
  | 'additional_monitoring'
  | 'other';

export type AppointmentInitiator = 'doctor' | 'patient';

export type ConsultationMode = 'in_person' | 'online';

export type CareVisibility = 'private' | 'shared_with_patient';

export interface AppointmentRescheduleEntry {
  previousAppointmentDate: string;
  previousTimeSlot: string;
  previousConsultationMode?: ConsultationMode;
  reason?: string;
  changedBy: AppointmentInitiator;
  changedAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName?: string;
  patientEmail?: string;
  patientPhone?: string;
  patientOnboardingType?: string;
  patientPregnancyWeek?: number;
  patientTrimester?: number;
  doctorId: string;
  doctorName?: string;
  doctorSpecialization?: string;
  doctorQualification?: string;
  doctorClinicName?: string;
  doctorClinicAddress?: string;
  doctorProfileImage?: string;
  appointmentDate: string;
  timeSlot: string;
  appointmentType?: AppointmentType;
  consultationMode?: ConsultationMode;
  status: AppointmentStatus;
  initiatedBy?: AppointmentInitiator;
  reason?: string;
  followUpInstructions?: string;
  recommendedTestsOrReports?: string;
  additionalNotes?: string;
  recommendedNextVisitDate?: string | null;
  consultationNotes?: string;
  consultationVisibility?: CareVisibility;
  prescription?: string;
  prescriptionVisibility?: CareVisibility;
  respondedAt?: string | null;
  rejectionReason?: string;
  rescheduledAt?: string | null;
  rescheduleHistory?: AppointmentRescheduleEntry[];
  cancelledBy?: 'patient' | 'doctor' | 'admin';
  cancelReason?: string;
  completedAt?: string;
  createdAt?: string;
}

export interface BookAppointmentRequest {
  doctorId?: string;
  appointmentDate: string;
  timeSlot: string;
  appointmentType?: AppointmentType;
  consultationMode?: ConsultationMode;
  reason?: string;
}

export interface DoctorScheduleAppointmentRequest {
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

export interface RespondAppointmentRequestPayload {
  action: 'accept' | 'reject';
  rejectionReason?: string;
}

export interface RescheduleAppointmentRequest {
  appointmentDate: string;
  timeSlot: string;
  consultationMode?: ConsultationMode;
  reason?: string;
  followUpInstructions?: string;
  recommendedTestsOrReports?: string;
  additionalNotes?: string;
}

export interface CompleteAppointmentRequest {
  consultationNotes?: string;
  prescription?: string;
  consultationVisibility?: CareVisibility;
  prescriptionVisibility?: CareVisibility;
}

export interface CancelAppointmentRequest {
  cancelReason?: string;
}

// ── Primary Doctor Relationships ─────────────
export type PrimaryDoctorStatusType =
  | 'pending'
  | 'active'
  | 'declined'
  | 'cancelled'
  | 'ended';

export interface PrimaryDoctorRelationship {
  id: string;
  patientId: string;
  patientName?: string;
  patientEmail?: string;
  patientPhone?: string;
  patientOnboardingType?: string;
  patientPregnancyWeek?: number;
  patientPregnancyDay?: number;
  patientTrimester?: number;
  patientEdd?: string;
  sharePregnancyDetails?: boolean;
  shareMedicalRecordsConsent?: boolean;
  doctorId: string;
  doctorName?: string;
  doctorSpecialization?: string;
  doctorQualification?: string;
  doctorClinicName?: string;
  doctorClinicAddress?: string;
  doctorProfileImage?: string;
  doctor?: VerifiedDoctor;
  status: PrimaryDoctorStatusType;
  requestedAt?: string;
  respondedAt?: string;
  acceptedAt?: string;
  declinedAt?: string;
  endedAt?: string;
  rejectionReason?: string;
  declineReason?: string;
  history?: Array<{
    event: string;
    timestamp: string;
    note?: string;
    previousDoctorName?: string;
  }>;
}

export interface PatientPrimaryDoctorStatus {
  status?: 'none' | 'pending' | 'active';
  hasPrimaryDoctor: boolean;
  hasPendingRequest: boolean;
  primaryDoctor?: VerifiedDoctor;
  pendingDoctor?: VerifiedDoctor;
  pendingRequest?: {
    id: string;
    doctor: VerifiedDoctor;
    requestedAt: string;
  };
  relationship?: PrimaryDoctorRelationship;
  latestRelationshipStatus?: PrimaryDoctorStatusType;
  latestRelationship?: PrimaryDoctorRelationship;
  relationshipHistory?: PrimaryDoctorRelationship[];
  relationshipId?: string;
}

export interface RequestPrimaryDoctorOptions {
  sharePregnancyDetails?: boolean;
  shareMedicalRecordsConsent?: boolean;
}

export interface UpdatePrimaryDoctorConsentRequest {
  sharePregnancyDetails?: boolean;
  shareMedicalRecordsConsent?: boolean;
}

export interface RespondPrimaryDoctorRequest {
  action: 'accept' | 'decline';
  reason?: string;
}

// ── Doctor Reports ───────────────────────────
export type DoctorReportReason =
  | 'unprofessional_behavior'
  | 'missed_appointment'
  | 'incorrect_prescription'
  | 'billing_issue'
  | 'other';

export type DoctorReportStatus =
  | 'pending'
  | 'reviewed'
  | 'resolved'
  | 'dismissed';

export interface DoctorReport {
  id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  appointmentId?: string;
  reason: DoctorReportReason;
  description: string;
  status: DoctorReportStatus;
  adminRemarks?: string;
  createdAt?: string;
}

export interface SubmitDoctorReportRequest {
  doctorId: string;
  appointmentId?: string;
  reason: DoctorReportReason;
  description: string;
}

// ── Patient-Wise Doctor Dashboard ────────────
export type DoctorPatientLatestReportStatus =
  | 'none'
  | 'consent_required'
  | 'pending_review'
  | 'results_available'
  | 'uploaded';

export type DoctorPatientTrimesterFilter = 'all' | '1' | '2' | '3' | 'unknown';

export interface DoctorPatientsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  trimester?: DoctorPatientTrimesterFilter;
}

export interface DoctorPatientSummary {
  patientId: string;
  relationshipId: string;
  name: string;
  fullName?: string;
  email?: string;
  phone?: string;
  profileImage?: string;
  onboardingType?: string;
  relationshipStatus: 'active';
  connectedAt?: string;
  sharePregnancyDetails: boolean;
  shareMedicalRecordsConsent: boolean;
  pregnancyWeek?: number;
  pregnancyDay?: number;
  trimester?: number;
  lmpDate?: string;
  edd?: string;
  lastConsultationDate?: string | null;
  nextAppointment?: {
    id: string;
    appointmentDate: string;
    timeSlot: string;
    appointmentType?: AppointmentType;
    consultationMode?: ConsultationMode;
  } | null;
  pendingInvestigationsCount: number;
  latestReportStatus: DoctorPatientLatestReportStatus;
  latestReportLabel?: string;
  latestReportDate?: string | null;
}

export interface PaginatedDoctorPatientsResponse {
  items: DoctorPatientSummary[];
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

export interface DoctorPatientProfileOverview {
  patient: DoctorPatientSummary & {
    cycleLength?: number;
    periodLength?: number;
    emergencyContactsCount: number;
    joinedAt?: string;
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

export interface DoctorPatientMedicalRecordsResponse {
  consentGranted: boolean;
  records: import('@/features/medicalRecords/types/medicalRecord.types').PaginatedMedicalRecordsResponse | null;
}

export interface DoctorPatientConsultationsResponse {
  appointmentConsultations: Appointment[];
  consultationNotes: import('@/features/care/types/care.types').ConsultationNote[];
  prescriptions: import('@/features/care/types/care.types').Prescription[];
  followUpRecommendations: import('@/features/care/types/care.types').FollowUpRecommendation[];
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

export interface DoctorPatientCareTimelineItem {
  id: string;
  eventType: DoctorPatientTimelineEventType;
  title: string;
  description: string;
  date: string;
  status: string;
  actorName?: string;
  sourceId: string;
}

