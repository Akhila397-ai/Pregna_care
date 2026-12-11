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

export interface ConsultationNote {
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
  visibility: CareVisibility;
  sharedAt?: string;
  sharedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionMedication {
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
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
  doctorClinicName?: string;
  appointmentId?: string;
  consultationNoteId?: string;
  prescriptionDate: string;
  medications: PrescriptionMedication[];
  generalInstructions?: string;
  status: PrescriptionStatus;
  visibility: CareVisibility;
  sharedAt?: string;
  sharedBy?: string;
  document?: PrescriptionDocumentMeta | null;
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

export interface CreateConsultationNotePayload {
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
  visibility?: CareVisibility;
}

export interface UpdateConsultationNotePayload {
  appointmentId?: string | null;
  consultationDate?: string;
  summary?: string;
  symptomsOrConcerns?: string | null;
  diagnosis?: string | null;
  treatmentPlan?: string | null;
  recommendations?: string | null;
  patientInstructions?: string | null;
  privateNotes?: string | null;
  visibility?: CareVisibility;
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
}

export interface UpdatePrescriptionPayload {
  appointmentId?: string | null;
  consultationNoteId?: string | null;
  prescriptionDate?: string;
  medications?: PrescriptionMedication[];
  generalInstructions?: string | null;
  status?: PrescriptionStatus;
  visibility?: CareVisibility;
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
