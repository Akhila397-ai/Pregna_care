import "reflect-metadata";
import { RecordVisibility } from "../../../models/appointment.model.js";
import { FollowUpStatus } from "../../../models/followUpRecommendation.model.js";
import { PrescriptionStatus } from "../../../models/prescription.model.js";
import type { ICareRepository } from "../../../repositories/care/interface/ICare.repository.js";
import type { IPrimaryDoctorRepository } from "../../../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../../../repositories/appointment/interface/IAppointment.repository.js";
import type { IDoctorRepository } from "../../../repositories/doctor/interface/IDoctor.repository.js";
import type { ITestRecordRepository } from "../../../repositories/testRecord/interface/ITestRecord.repository.js";
import type { IScheduleRepository } from "../../../repositories/schedule/interface/ISchedule.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IStorageService } from "../../storage/interface/IStorage.service.js";
import type { UploadedMedicalFile } from "../../medicalRecord/interface/IMedicalRecord.service.js";
import type { CareRequester, ICareService, PrescriptionDocumentStreamDTO } from "../interface/ICare.service.js";
import { ConsultationNoteDTO, CreateConsultationNoteDTO, CreateFollowUpDTO, CreatePrescriptionDTO, FollowUpRecommendationDTO, PatientCareOverviewDTO, PrescriptionDTO, UpdateConsultationNoteDTO, UpdateFollowUpDTO, UpdatePrescriptionDTO } from "../../../dtos/care.dto.js";
export declare class CareService implements ICareService {
    private careRepository;
    private primaryDoctorRepository;
    private appointmentRepository;
    private doctorRepository;
    private testRecordRepository;
    private scheduleRepository;
    private userRepository;
    private storageService;
    constructor(careRepository: ICareRepository, primaryDoctorRepository: IPrimaryDoctorRepository, appointmentRepository: IAppointmentRepository, doctorRepository: IDoctorRepository, testRecordRepository: ITestRecordRepository, scheduleRepository: IScheduleRepository, userRepository: IUserRepository, storageService: IStorageService);
    private verifyDoctorPatientAccess;
    private ensurePatientExists;
    private getDoctorApplicationId;
    private verifyLinkedIds;
    private syncFollowUpScheduleItem;
    getPatientCareOverview(patientId: string): Promise<PatientCareOverviewDTO>;
    getSharedConsultationForPatient(patientId: string, consultationId: string): Promise<ConsultationNoteDTO>;
    getSharedPrescriptionForPatient(patientId: string, prescriptionId: string): Promise<PrescriptionDTO>;
    completeFollowUpAsPatient(patientId: string, followUpId: string): Promise<FollowUpRecommendationDTO>;
    scheduleFollowUpAsPatient(patientId: string, followUpId: string): Promise<FollowUpRecommendationDTO>;
    private findAuthorizedPrescriptionForFile;
    getPrescriptionDocumentFile(requester: CareRequester, prescriptionId: string): Promise<PrescriptionDocumentStreamDTO>;
    getPrescriptionDocumentSignedUrl(requester: CareRequester, prescriptionId: string, disposition: "inline" | "attachment"): Promise<{
        url: string;
        expiresIn: number;
    }>;
    getDoctorConsultations(doctorId: string, filters?: {
        patientId?: string;
        visibility?: RecordVisibility;
    }): Promise<ConsultationNoteDTO[]>;
    createConsultationNote(doctorId: string, dto: CreateConsultationNoteDTO): Promise<ConsultationNoteDTO>;
    updateConsultationNote(doctorId: string, consultationId: string, dto: UpdateConsultationNoteDTO): Promise<ConsultationNoteDTO>;
    shareConsultationNote(doctorId: string, consultationId: string): Promise<ConsultationNoteDTO>;
    deleteConsultationNote(doctorId: string, consultationId: string): Promise<void>;
    getDoctorPrescriptions(doctorId: string, filters?: {
        patientId?: string;
        status?: PrescriptionStatus;
        visibility?: RecordVisibility;
    }): Promise<PrescriptionDTO[]>;
    createPrescription(doctorId: string, dto: CreatePrescriptionDTO): Promise<PrescriptionDTO>;
    updatePrescription(doctorId: string, prescriptionId: string, dto: UpdatePrescriptionDTO): Promise<PrescriptionDTO>;
    sharePrescription(doctorId: string, prescriptionId: string): Promise<PrescriptionDTO>;
    uploadPrescriptionDocument(doctorId: string, prescriptionId: string, file?: UploadedMedicalFile): Promise<PrescriptionDTO>;
    deletePrescription(doctorId: string, prescriptionId: string): Promise<void>;
    getDoctorFollowUps(doctorId: string, filters?: {
        patientId?: string;
        status?: FollowUpStatus;
        visibility?: RecordVisibility;
    }): Promise<FollowUpRecommendationDTO[]>;
    createFollowUp(doctorId: string, dto: CreateFollowUpDTO): Promise<FollowUpRecommendationDTO>;
    private applyFollowUpUpdate;
    updateFollowUp(doctorId: string, followUpId: string, dto: UpdateFollowUpDTO): Promise<FollowUpRecommendationDTO>;
    shareFollowUp(doctorId: string, followUpId: string): Promise<FollowUpRecommendationDTO>;
    deleteFollowUp(doctorId: string, followUpId: string): Promise<void>;
}
//# sourceMappingURL=care.service.d.ts.map