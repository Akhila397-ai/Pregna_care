import "reflect-metadata";
import { StorageProvider } from "../../../utils/s3Upload.js";
import type { IMedicalRecordRepository } from "../../../repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { IPrimaryDoctorRepository } from "../../../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../../../repositories/appointment/interface/IAppointment.repository.js";
import type { IStorageService } from "../../storage/interface/IStorage.service.js";
import type { IMedicalRecordService, RecordRequester, UploadedMedicalFile } from "../interface/IMedicalRecord.service.js";
import { CreateMedicalRecordInputDTO, MedicalRecordDTO, MedicalRecordFileStreamDTO, MedicalRecordFilterQueryDTO, PaginatedMedicalRecordsDTO } from "../../../dtos/medicalRecord.dto.js";
export declare class MedicalRecordService implements IMedicalRecordService {
    private medicalRecordRepository;
    private primaryDoctorRepository;
    private appointmentRepository;
    private storageService;
    constructor(medicalRecordRepository: IMedicalRecordRepository, primaryDoctorRepository: IPrimaryDoctorRepository, appointmentRepository: IAppointmentRepository, storageService: IStorageService);
    protected uploadObject(buffer: Buffer, key: string, mimetype: string): Promise<StorageProvider>;
    protected getObjectStream(key: string, provider: StorageProvider): Promise<import("../../storage/interface/IStorage.service.js").StoredObjectStream>;
    protected getSignedObjectUrl(key: string, provider: StorageProvider, disposition: "inline" | "attachment", fileName: string, mimeType: string, expiresIn?: number): Promise<string>;
    protected deleteObjectStrict(key: string, provider: StorageProvider): Promise<void>;
    private verifyDoctorPatientAccess;
    private authorizeRecordRead;
    uploadRecord(patientId: string, input: CreateMedicalRecordInputDTO, file?: UploadedMedicalFile): Promise<MedicalRecordDTO>;
    getPatientRecords(patientId: string, query: MedicalRecordFilterQueryDTO): Promise<PaginatedMedicalRecordsDTO>;
    getPatientRecordsForDoctor(doctorId: string, patientId: string, query: MedicalRecordFilterQueryDTO): Promise<PaginatedMedicalRecordsDTO>;
    getRecordById(requester: RecordRequester, recordId: string): Promise<MedicalRecordDTO>;
    getRecordFile(requester: RecordRequester, recordId: string): Promise<MedicalRecordFileStreamDTO>;
    getRecordSignedUrl(requester: RecordRequester, recordId: string, disposition: "inline" | "attachment"): Promise<{
        url: string;
        expiresIn: number;
    }>;
    deleteRecord(patientId: string, recordId: string): Promise<void>;
}
//# sourceMappingURL=medicalRecord.service.d.ts.map