import {
  CreateMedicalRecordInputDTO,
  MedicalRecordDTO,
  MedicalRecordFileStreamDTO,
  MedicalRecordFilterQueryDTO,
  PaginatedMedicalRecordsDTO,
} from "../../../dtos/medicalRecord.dto.js";
import { UserRole } from "../../../types/roles.js";

export interface RecordRequester {
  userId: string;
  role: UserRole;
}

export interface UploadedMedicalFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

export interface IMedicalRecordService {
  uploadRecord(
    patientId: string,
    input: CreateMedicalRecordInputDTO,
    file?: UploadedMedicalFile
  ): Promise<MedicalRecordDTO>;

  getPatientRecords(
    patientId: string,
    query: MedicalRecordFilterQueryDTO
  ): Promise<PaginatedMedicalRecordsDTO>;

  getPatientRecordsForDoctor(
    doctorId: string,
    patientId: string,
    query: MedicalRecordFilterQueryDTO
  ): Promise<PaginatedMedicalRecordsDTO>;

  getRecordById(
    requester: RecordRequester,
    recordId: string
  ): Promise<MedicalRecordDTO>;

  getRecordFile(
    requester: RecordRequester,
    recordId: string
  ): Promise<MedicalRecordFileStreamDTO>;

  getRecordSignedUrl(
    requester: RecordRequester,
    recordId: string,
    disposition: "inline" | "attachment"
  ): Promise<{ url: string; expiresIn: number }>;

  deleteRecord(patientId: string, recordId: string): Promise<void>;
}
