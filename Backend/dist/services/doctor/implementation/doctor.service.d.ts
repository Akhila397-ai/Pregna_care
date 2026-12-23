import 'reflect-metadata';
import type { IDoctorRepository } from '../../../repositories/doctor/interface/IDoctor.repository.js';
import type { IUserRepository } from '../../../repositories/auth/interface/IUser.repository.js';
import type { IAppointmentRepository } from '../../../repositories/appointment/interface/IAppointment.repository.js';
import type { IPrimaryDoctorRepository } from '../../../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js';
import type { IDoctorReportRepository } from '../../../repositories/doctorReport/interface/IDoctorReport.repository.js';
import type { ITestRecordRepository } from '../../../repositories/testRecord/interface/ITestRecord.repository.js';
import type { ITestRequestRepository } from '../../../repositories/testRequest/interface/ITestRequest.repository.js';
import type { IMedicalRecordRepository } from '../../../repositories/medicalRecord/interface/IMedicalRecord.repository.js';
import type { ICareRepository } from '../../../repositories/care/interface/ICare.repository.js';
import type { IStorageService } from '../../storage/interface/IStorage.service.js';
import type { INotificationService } from '../../notification/interface/INotification.service.js';
import type { IDoctorService } from '../interface/IDoctor.service.js';
import type { MedicalRecordFilterQueryDTO } from '../../../dtos/medicalRecord.dto.js';
import { DoctorApplyDTO, DoctorDashboardDTO, DoctorStatusResponseDTO, UpdateDoctorProfileDTO, UpdateDoctorProfileResponseDTO, GetVerifiedDoctorsResponseDTO, BookAppointmentDTO, DoctorScheduleAppointmentDTO, RespondAppointmentRequestDTO, RescheduleAppointmentDTO, AppointmentDTO, CompleteAppointmentDTO, CancelAppointmentDTO, PatientPrimaryDoctorStatusDTO, PrimaryDoctorRelationshipDTO, RequestPrimaryDoctorDTO, RespondPrimaryDoctorRequestDTO, SubmitDoctorReportDTO, DoctorReportDTO, AdminDoctorReportFilterQueryDTO, AdminDoctorReportsOverviewDTO, PaginatedDoctorReportsDTO, UpdatePrimaryDoctorConsentDTO, DoctorPatientsQueryDTO, PaginatedDoctorPatientsDTO, DoctorPatientProfileOverviewDTO, DoctorPatientMedicalRecordsResponseDTO, DoctorPatientConsultationsResponseDTO, DoctorPatientCareTimelineItemDTO } from '../../../dtos/doctor.dto.js';
export interface UploadFiles {
    profileImage?: Express.Multer.File[];
    degreeCertificate?: Express.Multer.File[];
    registrationCertificate?: Express.Multer.File[];
    governmentId?: Express.Multer.File[];
}
export type DoctorVerificationDocumentType = 'degreeCertificate' | 'registrationCertificate' | 'governmentId';
export declare class DoctorService implements IDoctorService {
    private doctorRepository;
    private userRepository;
    private appointmentRepository;
    private primaryDoctorRepository;
    private doctorReportRepository;
    private storageService;
    private testRecordRepository?;
    private medicalRecordRepository?;
    private careRepository?;
    private testRequestRepository?;
    private notificationService?;
    constructor(doctorRepository: IDoctorRepository, userRepository: IUserRepository, appointmentRepository: IAppointmentRepository, primaryDoctorRepository: IPrimaryDoctorRepository, doctorReportRepository: IDoctorReportRepository, storageService: IStorageService, testRecordRepository?: ITestRecordRepository | undefined, medicalRecordRepository?: IMedicalRecordRepository | undefined, careRepository?: ICareRepository | undefined, testRequestRepository?: ITestRequestRepository | undefined, notificationService?: INotificationService | undefined);
    apply(userId: string, data: DoctorApplyDTO, files: {
        [field: string]: Express.Multer.File[];
    }): Promise<{
        message: "Your doctor application has been submitted and is awaiting review.";
        application: import("../../../dtos/doctor.dto.js").DoctorApplicationDTO;
    }>;
    resubmitDocuments(userId: string, files: UploadFiles): Promise<DoctorStatusResponseDTO>;
    getMyStatus(userId: string): Promise<DoctorStatusResponseDTO>;
    getMyVerificationDocumentFile(userId: string, documentType: DoctorVerificationDocumentType): Promise<{
        stream: import("node:stream").Readable;
        mimeType: string;
        fileName: string;
        fileSize: number | undefined;
    }>;
    getMyDashboard(userId: string): Promise<DoctorDashboardDTO>;
    updateMyProfile(doctorId: string, data: UpdateDoctorProfileDTO, profileImageFile?: Express.Multer.File): Promise<UpdateDoctorProfileResponseDTO>;
    getVerifiedDoctors(): Promise<GetVerifiedDoctorsResponseDTO>;
    private readonly _slotLocks;
    private _withDoctorSlotLock;
    private _parseTimeToMinutes;
    private _validateSlotWithinAvailability;
    private _parseAppointmentDateNotInPast;
    private _createPatientAppointmentRequest;
    bookAppointment(patientId: string, data: BookAppointmentDTO): Promise<AppointmentDTO>;
    requestAppointment(patientId: string, data: BookAppointmentDTO): Promise<AppointmentDTO>;
    scheduleDoctorAppointment(doctorId: string, data: DoctorScheduleAppointmentDTO): Promise<AppointmentDTO>;
    getPatientAppointments(patientId: string): Promise<AppointmentDTO[]>;
    getDoctorAppointments(doctorId: string): Promise<AppointmentDTO[]>;
    respondToAppointmentRequest(doctorId: string, appointmentId: string, data: RespondAppointmentRequestDTO): Promise<AppointmentDTO>;
    rescheduleAppointment(actorId: string, appointmentId: string, data: RescheduleAppointmentDTO, rescheduledBy?: 'patient' | 'doctor'): Promise<AppointmentDTO>;
    completeAppointment(doctorId: string, appointmentId: string, data: CompleteAppointmentDTO): Promise<AppointmentDTO>;
    cancelAppointment(userId: string, appointmentId: string, data: CancelAppointmentDTO, cancelledBy?: 'patient' | 'doctor' | 'admin'): Promise<AppointmentDTO>;
    getPatientPrimaryDoctor(patientId: string): Promise<PatientPrimaryDoctorStatusDTO>;
    requestPrimaryDoctor(patientId: string, doctorId: string, options?: Pick<RequestPrimaryDoctorDTO, 'sharePregnancyDetails' | 'shareMedicalRecordsConsent'>): Promise<PrimaryDoctorRelationshipDTO>;
    cancelPrimaryDoctorRequest(patientId: string): Promise<{
        message: string;
    }>;
    removePrimaryDoctor(patientId: string): Promise<{
        message: string;
    }>;
    updatePrimaryDoctorConsent(patientId: string, consent: UpdatePrimaryDoctorConsentDTO): Promise<PrimaryDoctorRelationshipDTO>;
    getDoctorPrimaryRequests(doctorId: string, status?: string): Promise<PrimaryDoctorRelationshipDTO[]>;
    respondToPrimaryRequest(doctorId: string, requestId: string, data: RespondPrimaryDoctorRequestDTO): Promise<PrimaryDoctorRelationshipDTO>;
    private _extractRefId;
    private _computePatientPregnancyMetrics;
    private _verifyActivePrimaryPatient;
    private _buildDoctorPatientSummary;
    getMyPrimaryPatients(doctorId: string, query: DoctorPatientsQueryDTO): Promise<PaginatedDoctorPatientsDTO>;
    getMyPatientOverview(doctorId: string, patientId: string): Promise<DoctorPatientProfileOverviewDTO>;
    getMyPatientAppointments(doctorId: string, patientId: string): Promise<AppointmentDTO[]>;
    getMyPatientMedicalRecords(doctorId: string, patientId: string, query: MedicalRecordFilterQueryDTO): Promise<DoctorPatientMedicalRecordsResponseDTO>;
    getMyPatientConsultations(doctorId: string, patientId: string): Promise<DoctorPatientConsultationsResponseDTO>;
    getMyPatientCareTimeline(doctorId: string, patientId: string): Promise<DoctorPatientCareTimelineItemDTO[]>;
    submitDoctorReport(patientId: string, data: SubmitDoctorReportDTO): Promise<DoctorReportDTO>;
    getDoctorReportsOverview(): Promise<AdminDoctorReportsOverviewDTO>;
    getDoctorReports(query: AdminDoctorReportFilterQueryDTO): Promise<PaginatedDoctorReportsDTO>;
    getDoctorReportById(reportId: string): Promise<DoctorReportDTO>;
    resolveDoctorReport(reportId: string, adminRemarks: string, adminUserId: string, status?: 'under_investigation' | 'resolved'): Promise<DoctorReportDTO>;
    private _resolveStoredProvider;
    private _cleanupObjectsSafely;
    private _resolvePresignedUrls;
}
//# sourceMappingURL=doctor.service.d.ts.map