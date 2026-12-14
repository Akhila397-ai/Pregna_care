import type { Appointment, CareVisibility, VerifiedDoctor } from '@/features/doctor/types/doctor.types';

export type PrescriptionStatus = 'draft' | 'active' | 'completed' | 'cancelled';

export type FollowUpStatus = 'pending' | 'scheduled' | 'completed' | 'cancelled';

export interface CareDoctorSummary {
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
  availability?: VerifiedDoctor['availability'];
  consultationFee?: number;
  isPrimary: boolean;
  relationshipStatus?: 'active' | 'pending' | 'treating';
  upcomingAppointment?: Appointment | null;
}

export type ConsultationType =
  | 'routine_antenatal'
  | 'follow_up'
  | 'report_review'
  | 'urgent'
  | 'other';

export type ConsultationRecordStatus = 'draft' | 'finalized';

export interface ConsultationAuditEntry {
  action: 'created' | 'updated' | 'amended' | 'finalized' | 'shared';
  actorId: string;
  actorName?: string;
  timestamp: string;
  reason?: string;
  changedFields?: string[];
  summarySnapshot?: string;
}

export type MedicationRoute =
  | 'oral'
  | 'topical'
  | 'intravenous'
  | 'intramuscular'
  | 'subcutaneous'
  | 'inhalation'
  | 'ophthalmic'
  | 'otic'
  | 'nasal'
  | 'other';

export type MealTiming = 'before_food' | 'after_food' | 'with_food' | 'anytime';

export type MedicationStatus = 'active' | 'discontinued';

export interface PrescriptionAuditEntry {
  action:
    | 'created'
    | 'updated'
    | 'amended'
    | 'verified'
    | 'shared'
    | 'discontinued'
    | 'medication_discontinued'
    | 'document_uploaded';
  actorId: string;
  actorName?: string;
  timestamp: string;
  reason?: string;
  changedFields?: string[];
}

export interface ConsultationNote {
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
  visibility: CareVisibility;
  sharedAt?: string;
  sharedBy?: string;
  auditHistory?: ConsultationAuditEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionMedication {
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

export interface PrescriptionDocumentMeta {
  originalFileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileSize: number;
  uploadedAt: string;
}

export interface Prescription {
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
  medications: PrescriptionMedication[];
  generalInstructions?: string;
  status: PrescriptionStatus;
  doctorVerified: boolean;
  verifiedAt?: string;
  discontinueReason?: string;
  discontinuedAt?: string;
  visibility: CareVisibility;
  sharedAt?: string;
  sharedBy?: string;
  document?: PrescriptionDocumentMeta | null;
  hasGeneratedPdf: boolean;
  auditHistory?: PrescriptionAuditEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface FollowUpRecommendation {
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
  visibility: CareVisibility;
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

export type CareHistoryEventType =
  | 'consultation_completed'
  | 'consultation_note'
  | 'prescription'
  | 'test_completed'
  | 'test_results'
  | 'follow_up';

export interface CareHistoryItem {
  id: string;
  eventType: CareHistoryEventType;
  title: string;
  date: string;
  providerName: string;
  providerSpecialization?: string;
  description: string;
  status: string;
  sourceId: string;
  linkTarget:
    | 'appointments'
    | 'care_consultations'
    | 'care_prescriptions'
    | 'care_follow_ups'
    | 'tests';
}

export interface PatientCareOverview {
  primaryDoctor: CareDoctorSummary | null;
  pendingPrimaryDoctor: {
    relationshipId: string;
    doctor: VerifiedDoctor;
    requestedAt: string;
  } | null;
  otherTreatingDoctors: CareDoctorSummary[];
  upcomingAppointments: Appointment[];
  consultationNotes: ConsultationNote[];
  prescriptions: {
    active: Prescription[];
    historical: Prescription[];
  };
  followUpRecommendations: FollowUpRecommendation[];
  careHistory: CareHistoryItem[];
}

export type CareTimelineCategoryFilter =
  | 'all'
  | 'appointments'
  | 'consultations'
  | 'tests'
  | 'medical_reports'
  | 'prescriptions'
  | 'relationships'
  | 'pregnancy_milestones';

export type CareTimelineEventCategory = Exclude<
  CareTimelineCategoryFilter,
  'all'
>;

export type CareTimelineEventType =
  | 'relationship_established'
  | 'relationship_ended'
  | 'relationship_changed'
  | 'appointment_booked'
  | 'appointment_confirmed'
  | 'appointment_completed'
  | 'appointment_cancelled'
  | 'appointment_rescheduled'
  | 'consultation_completed'
  | 'test_requested'
  | 'report_uploaded'
  | 'report_reviewed'
  | 'feedback_shared'
  | 'prescription_created'
  | 'prescription_updated'
  | 'prescription_discontinued'
  | 'follow_up_recommended'
  | 'follow_up_scheduled'
  | 'pregnancy_milestone';

export type CareTimelineLinkTarget =
  | 'appointments'
  | 'consultations'
  | 'tests'
  | 'records'
  | 'prescriptions'
  | 'doctors'
  | 'pregnancy';

export interface CareTimelineEvent {
  id: string;
  patientId: string;
  eventType: CareTimelineEventType;
  category: CareTimelineEventCategory;
  title: string;
  description: string;
  timestamp: string;
  sourceId: string;
  sourceModule: string;
  doctorId?: string;
  doctorName?: string;
  doctorSpecialization?: string;
  status: string;
  isUpcoming: boolean;
  visibility: 'shared_with_patient' | 'private' | 'patient_owned';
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
  details?: Array<{ label: string; value: string }>;
}

export interface CareTimelineQuery {
  category?: CareTimelineCategoryFilter;
  sort?: 'newest' | 'oldest';
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface CareTimelinePregnancySummary {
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

export interface CareTimelineResponse {
  items: CareTimelineEvent[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  countsByCategory: Record<CareTimelineCategoryFilter, number>;
  pregnancySummary: CareTimelinePregnancySummary;
}

export interface CreateConsultationNotePayload {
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
  visibility?: CareVisibility;
}

export interface UpdateConsultationNotePayload {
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
  visibility?: CareVisibility;
  amendmentReason?: string;
}

export interface CreatePrescriptionPayload {
  patientId: string;
  appointmentId?: string;
  consultationNoteId?: string;
  prescriptionDate: string;
  medications: PrescriptionMedication[];
  generalInstructions?: string;
  status?: PrescriptionStatus;
  visibility?: CareVisibility;
  doctorVerified?: boolean;
}

export interface UpdatePrescriptionPayload {
  appointmentId?: string | null;
  consultationNoteId?: string | null;
  prescriptionDate?: string;
  medications?: PrescriptionMedication[];
  generalInstructions?: string | null;
  status?: PrescriptionStatus;
  visibility?: CareVisibility;
  doctorVerified?: boolean;
  amendmentReason?: string;
}

export interface DiscontinuePrescriptionPayload {
  medicationIndex?: number;
  reason: string;
}

export interface CreateFollowUpPayload {
  patientId: string;
  appointmentId?: string;
  testRecordId?: string;
  consultationNoteId?: string;
  title: string;
  description?: string;
  recommendedDate?: string;
  timeframe?: string;
  status?: FollowUpStatus;
  visibility?: CareVisibility;
  reminder?: {
    enabled: boolean;
    reminderTime?: string;
  };
}

export interface UpdateFollowUpPayload {
  appointmentId?: string | null;
  testRecordId?: string | null;
  consultationNoteId?: string | null;
  title?: string;
  description?: string | null;
  recommendedDate?: string | null;
  timeframe?: string | null;
  status?: FollowUpStatus;
  visibility?: CareVisibility;
  reminder?: {
    enabled: boolean;
    reminderTime?: string;
  };
}
