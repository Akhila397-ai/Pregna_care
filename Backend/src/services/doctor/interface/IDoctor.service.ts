import {
  DoctorApplyDTO,
  DoctorApplyResponseDTO,
  DoctorStatusResponseDTO,
  DoctorDashboardDTO,
  GetVerifiedDoctorsResponseDTO,
  BookAppointmentDTO,
  DoctorScheduleAppointmentDTO,
  RespondAppointmentRequestDTO,
  RescheduleAppointmentDTO,
  AppointmentDTO,
  CompleteAppointmentDTO,
  CancelAppointmentDTO,
  PatientPrimaryDoctorStatusDTO,
  PrimaryDoctorRelationshipDTO,
  RequestPrimaryDoctorDTO,
  RespondPrimaryDoctorRequestDTO,
  SubmitDoctorReportDTO,
  DoctorReportDTO,
  UpdatePrimaryDoctorConsentDTO,
  DoctorPatientsQueryDTO,
  PaginatedDoctorPatientsDTO,
  DoctorPatientProfileOverviewDTO,
  DoctorPatientMedicalRecordsResponseDTO,
  DoctorPatientConsultationsResponseDTO,
  DoctorPatientCareTimelineItemDTO,
} from "../../../dtos/doctor.dto.js";
import type { MedicalRecordFilterQueryDTO } from "../../../dtos/medicalRecord.dto.js";
import { UploadFiles } from "../implementation/doctor.service.js";

export interface IDoctorService {
  apply(userId: string, data: DoctorApplyDTO, files: UploadFiles): Promise<DoctorApplyResponseDTO>;
  getMyStatus(userId: string): Promise<DoctorStatusResponseDTO>;
  getMyDashboard(userId: string): Promise<DoctorDashboardDTO>;
  getVerifiedDoctors(): Promise<GetVerifiedDoctorsResponseDTO>;

  // ── Appointments ───────────────────────────
  bookAppointment(patientId: string, data: BookAppointmentDTO): Promise<AppointmentDTO>;
  requestAppointment(patientId: string, data: BookAppointmentDTO): Promise<AppointmentDTO>;
  scheduleDoctorAppointment(doctorId: string, data: DoctorScheduleAppointmentDTO): Promise<AppointmentDTO>;
  getPatientAppointments(patientId: string): Promise<AppointmentDTO[]>;
  getDoctorAppointments(doctorId: string): Promise<AppointmentDTO[]>;
  respondToAppointmentRequest(doctorId: string, appointmentId: string, data: RespondAppointmentRequestDTO): Promise<AppointmentDTO>;
  rescheduleAppointment(doctorId: string, appointmentId: string, data: RescheduleAppointmentDTO): Promise<AppointmentDTO>;
  completeAppointment(doctorId: string, appointmentId: string, data: CompleteAppointmentDTO): Promise<AppointmentDTO>;
  cancelAppointment(
    userId: string,
    appointmentId: string,
    data: CancelAppointmentDTO,
    cancelledBy?: 'patient' | 'doctor' | 'admin'
  ): Promise<AppointmentDTO>;

  // ── Primary Doctor Relationships ───────────
  getPatientPrimaryDoctor(patientId: string): Promise<PatientPrimaryDoctorStatusDTO>;
  requestPrimaryDoctor(
    patientId: string,
    doctorId: string,
    options?: Pick<RequestPrimaryDoctorDTO, 'sharePregnancyDetails' | 'shareMedicalRecordsConsent'>
  ): Promise<PrimaryDoctorRelationshipDTO>;
  cancelPrimaryDoctorRequest(patientId: string): Promise<{ message: string }>;
  removePrimaryDoctor(patientId: string): Promise<{ message: string }>;
  updatePrimaryDoctorConsent(
    patientId: string,
    consent: UpdatePrimaryDoctorConsentDTO
  ): Promise<PrimaryDoctorRelationshipDTO>;
  getDoctorPrimaryRequests(doctorId: string, status?: string): Promise<PrimaryDoctorRelationshipDTO[]>;
  respondToPrimaryRequest(doctorId: string, requestId: string, data: RespondPrimaryDoctorRequestDTO): Promise<PrimaryDoctorRelationshipDTO>;

  // ── Patient-Wise Doctor Dashboard ───────────
  getMyPrimaryPatients(
    doctorId: string,
    query: DoctorPatientsQueryDTO
  ): Promise<PaginatedDoctorPatientsDTO>;
  getMyPatientOverview(
    doctorId: string,
    patientId: string
  ): Promise<DoctorPatientProfileOverviewDTO>;
  getMyPatientAppointments(
    doctorId: string,
    patientId: string
  ): Promise<AppointmentDTO[]>;
  getMyPatientMedicalRecords(
    doctorId: string,
    patientId: string,
    query: MedicalRecordFilterQueryDTO
  ): Promise<DoctorPatientMedicalRecordsResponseDTO>;
  getMyPatientConsultations(
    doctorId: string,
    patientId: string
  ): Promise<DoctorPatientConsultationsResponseDTO>;
  getMyPatientCareTimeline(
    doctorId: string,
    patientId: string
  ): Promise<DoctorPatientCareTimelineItemDTO[]>;

  // ── Reporting ──────────────────────────────
  submitDoctorReport(patientId: string, data: SubmitDoctorReportDTO): Promise<DoctorReportDTO>;
  getDoctorReports(status?: string): Promise<DoctorReportDTO[]>;
  resolveDoctorReport(reportId: string, adminRemarks: string, adminUserId: string): Promise<DoctorReportDTO>;
}


