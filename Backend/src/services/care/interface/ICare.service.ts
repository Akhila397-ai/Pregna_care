import { RecordVisibility } from "../../../models/appointment.model.js";
import { FollowUpStatus } from "../../../models/followUpRecommendation.model.js";
import { MedicalRecordMimeType } from "../../../models/medicalRecord.model.js";
import { PrescriptionStatus } from "../../../models/prescription.model.js";
import type { UploadedMedicalFile } from "../../medicalRecord/interface/IMedicalRecord.service.js";
import {
  CareTimelineQueryDTO,
  CareTimelineResponseDTO,
  ConsultationNoteDTO,
  CreateConsultationNoteDTO,
  CreateFollowUpDTO,
  CreatePrescriptionDTO,
  DiscontinuePrescriptionDTO,
  FollowUpRecommendationDTO,
  PatientCareOverviewDTO,
  PrescriptionDTO,
  UpdateConsultationNoteDTO,
  UpdateFollowUpDTO,
  UpdatePrescriptionDTO,
} from "../../../dtos/care.dto.js";
import { UserRole } from "../../../types/roles.js";

export interface CareRequester {
  userId: string;
  role: UserRole;
}

export interface PrescriptionDocumentStreamDTO {
  stream: NodeJS.ReadableStream;
  mimeType: MedicalRecordMimeType;
  fileName: string;
  fileSize: number;
}

export interface ICareService {
  // Patient Care Overview & Unified Pregnancy Timeline
  getPatientCareOverview(patientId: string): Promise<PatientCareOverviewDTO>;
  getPatientPregnancyCareTimeline(
    patientId: string,
    query: CareTimelineQueryDTO
  ): Promise<CareTimelineResponseDTO>;
  getDoctorPatientCareTimeline(
    doctorId: string,
    patientId: string,
    query: CareTimelineQueryDTO
  ): Promise<CareTimelineResponseDTO>;
  getSharedConsultationForPatient(
    patientId: string,
    consultationId: string
  ): Promise<ConsultationNoteDTO>;
  getSharedPrescriptionForPatient(
    patientId: string,
    prescriptionId: string
  ): Promise<PrescriptionDTO>;
  completeFollowUpAsPatient(
    patientId: string,
    followUpId: string
  ): Promise<FollowUpRecommendationDTO>;
  scheduleFollowUpAsPatient(
    patientId: string,
    followUpId: string
  ): Promise<FollowUpRecommendationDTO>;

  // Prescription Document Download (Patient & Authorized Doctor)
  getPrescriptionDocumentFile(
    requester: CareRequester,
    prescriptionId: string
  ): Promise<PrescriptionDocumentStreamDTO>;
  getPrescriptionDocumentSignedUrl(
    requester: CareRequester,
    prescriptionId: string,
    disposition: "inline" | "attachment"
  ): Promise<{ url: string; expiresIn: number }>;

  // Doctor Consultation Notes
  getDoctorConsultations(
    doctorId: string,
    filters?: { patientId?: string; visibility?: RecordVisibility }
  ): Promise<ConsultationNoteDTO[]>;
  createConsultationNote(
    doctorId: string,
    dto: CreateConsultationNoteDTO
  ): Promise<ConsultationNoteDTO>;
  updateConsultationNote(
    doctorId: string,
    consultationId: string,
    dto: UpdateConsultationNoteDTO
  ): Promise<ConsultationNoteDTO>;
  shareConsultationNote(
    doctorId: string,
    consultationId: string
  ): Promise<ConsultationNoteDTO>;
  deleteConsultationNote(
    doctorId: string,
    consultationId: string
  ): Promise<void>;

  // Doctor Prescriptions
  getDoctorPrescriptions(
    doctorId: string,
    filters?: {
      patientId?: string;
      status?: PrescriptionStatus;
      visibility?: RecordVisibility;
    }
  ): Promise<PrescriptionDTO[]>;
  createPrescription(
    doctorId: string,
    dto: CreatePrescriptionDTO
  ): Promise<PrescriptionDTO>;
  updatePrescription(
    doctorId: string,
    prescriptionId: string,
    dto: UpdatePrescriptionDTO
  ): Promise<PrescriptionDTO>;
  sharePrescription(
    doctorId: string,
    prescriptionId: string
  ): Promise<PrescriptionDTO>;
  discontinuePrescription(
    doctorId: string,
    prescriptionId: string,
    dto: DiscontinuePrescriptionDTO
  ): Promise<PrescriptionDTO>;
  uploadPrescriptionDocument(
    doctorId: string,
    prescriptionId: string,
    file?: UploadedMedicalFile
  ): Promise<PrescriptionDTO>;
  deletePrescription(doctorId: string, prescriptionId: string): Promise<void>;

  // Doctor Follow-up Recommendations
  getDoctorFollowUps(
    doctorId: string,
    filters?: {
      patientId?: string;
      status?: FollowUpStatus;
      visibility?: RecordVisibility;
    }
  ): Promise<FollowUpRecommendationDTO[]>;
  createFollowUp(
    doctorId: string,
    dto: CreateFollowUpDTO
  ): Promise<FollowUpRecommendationDTO>;
  updateFollowUp(
    doctorId: string,
    followUpId: string,
    dto: UpdateFollowUpDTO
  ): Promise<FollowUpRecommendationDTO>;
  shareFollowUp(
    doctorId: string,
    followUpId: string
  ): Promise<FollowUpRecommendationDTO>;
  deleteFollowUp(doctorId: string, followUpId: string): Promise<void>;
}
