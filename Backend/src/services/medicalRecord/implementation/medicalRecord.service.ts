import "reflect-metadata";
import { injectable, inject } from "inversify";
import path from "node:path";

import { TYPES } from "../../../container/types.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import {
  AppError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import {
  generateMedicalRecordStorageKey,
  StorageProvider,
  validateMedicalRecordFile,
} from "../../../utils/s3Upload.js";
import { IMedicalRecordDocument } from "../../../models/medicalRecord.model.js";
import { toMedicalRecordDTO } from "../../../mapper/medicalRecord.mapper.js";
import type { IMedicalRecordRepository } from "../../../repositories/medicalRecord/interface/IMedicalRecord.repository.js";
import type { IPrimaryDoctorRepository } from "../../../repositories/primaryDoctor/interface/IPrimaryDoctor.repository.js";
import type { IAppointmentRepository } from "../../../repositories/appointment/interface/IAppointment.repository.js";
import type { IStorageService } from "../../storage/interface/IStorage.service.js";
import type {
  IMedicalRecordService,
  RecordRequester,
  UploadedMedicalFile,
} from "../interface/IMedicalRecord.service.js";
import {
  CreateMedicalRecordInputDTO,
  MedicalRecordDTO,
  MedicalRecordFileStreamDTO,
  MedicalRecordFilterQueryDTO,
  PaginatedMedicalRecordsDTO,
} from "../../../dtos/medicalRecord.dto.js";

const parseDateOnlyUTC = (dateStr: string): Date =>
  new Date(`${dateStr}T00:00:00.000Z`);

const parseEndOfDateUTC = (dateStr: string): Date =>
  new Date(`${dateStr}T23:59:59.999Z`);

const extractRefId = (value: unknown): string => {
  if (typeof value === "object" && value !== null && "_id" in value) {
    return String((value as { _id: unknown })._id);
  }
  return String(value ?? "");
};

@injectable()
export class MedicalRecordService implements IMedicalRecordService {
  constructor(
    @inject(TYPES.MedicalRecordRepository)
    private medicalRecordRepository: IMedicalRecordRepository,

    @inject(TYPES.PrimaryDoctorRepository)
    private primaryDoctorRepository: IPrimaryDoctorRepository,

    @inject(TYPES.AppointmentRepository)
    private appointmentRepository: IAppointmentRepository,

    @inject(TYPES.StorageService)
    private storageService: IStorageService
  ) {}

  protected async uploadObject(
    buffer: Buffer,
    key: string,
    mimetype: string
  ): Promise<StorageProvider> {
    return await this.storageService.uploadPrivateObject(buffer, key, mimetype);
  }

  protected async getObjectStream(key: string, provider: StorageProvider) {
    return await this.storageService.getPrivateObjectStream(key, provider);
  }

  protected async getSignedObjectUrl(
    key: string,
    provider: StorageProvider,
    disposition: "inline" | "attachment",
    fileName: string,
    mimeType: string,
    expiresIn = 120
  ): Promise<string> {
    const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "document";
    return await this.storageService.getSignedUrl(
      key,
      {
        expiresIn,
        contentDisposition: `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(safeAscii)}`,
        contentType: mimeType,
      },
      provider
    );
  }

  protected async deleteObjectStrict(
    key: string,
    provider: StorageProvider
  ): Promise<void> {
    await this.storageService.deleteObjectStrict(key, provider);
  }

  private async verifyDoctorPatientAccess(
    doctorId: string,
    patientId: string
  ): Promise<void> {
    const activePrimary =
      await this.primaryDoctorRepository.findActiveRelationship(patientId);

    if (
      activePrimary &&
      extractRefId(activePrimary.doctorId) === doctorId.toString() &&
      activePrimary.shareMedicalRecordsConsent !== false
    ) {
      return;
    }

    const appointments =
      await this.appointmentRepository.findDoctorAppointments(doctorId);

    const hasAuthorizedAppointment = appointments.some(
      (apt) =>
        extractRefId(apt.patientId) === patientId.toString() &&
        (apt.status === "scheduled" || apt.status === "completed")
    );

    if (!hasAuthorizedAppointment) {
      throw new ForbiddenError(HttpResponse.MEDICAL_RECORD_ACCESS_DENIED);
    }
  }

  private async authorizeRecordRead(
    record: IMedicalRecordDocument,
    requester: RecordRequester
  ): Promise<void> {
    const ownerId = record.patientId.toString();

    if (requester.role === "user") {
      if (ownerId !== requester.userId) {
        throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
      }
      return;
    }

    if (requester.role === "doctor") {
      const activePrimary =
        await this.primaryDoctorRepository.findActiveRelationship(ownerId);

      if (
        activePrimary &&
        extractRefId(activePrimary.doctorId) === requester.userId
      ) {
        if (activePrimary.shareMedicalRecordsConsent === false) {
          throw new ForbiddenError(HttpResponse.MEDICAL_RECORD_ACCESS_DENIED);
        }
        return;
      }

      if (record.testRequestId) {
        throw new ForbiddenError(HttpResponse.MEDICAL_RECORD_ACCESS_DENIED);
      }

      await this.verifyDoctorPatientAccess(requester.userId, ownerId);
      return;
    }

    throw new ForbiddenError(HttpResponse.MEDICAL_RECORD_ACCESS_DENIED);
  }

  async uploadRecord(
    patientId: string,
    input: CreateMedicalRecordInputDTO,
    file?: UploadedMedicalFile
  ): Promise<MedicalRecordDTO> {
    const validation = validateMedicalRecordFile(file);
    if (
      !validation.valid ||
      !file ||
      !validation.normalizedMimeType ||
      !validation.sanitizedFileName
    ) {
      throw new ValidationError(
        validation.error || "Please upload a valid PDF, JPG, or PNG file."
      );
    }

    const storageKey = generateMedicalRecordStorageKey(
      patientId,
      validation.normalizedMimeType
    );

    const storageProvider = await this.uploadObject(
      file.buffer,
      storageKey,
      validation.normalizedMimeType
    );

    try {
      const storedFileName = path.basename(storageKey);
      const created = await this.medicalRecordRepository.createRecord({
        patientId,
        doctorId: input.doctorId ?? null,
        testRequestId: input.testRequestId ?? null,
        reviewStatus: input.reviewStatus ?? null,
        title: input.title.trim(),
        category: input.category,
        description: input.description?.trim() || undefined,
        documentDate: parseDateOnlyUTC(input.documentDate),
        fileName: storedFileName,
        originalFileName: validation.sanitizedFileName,
        mimeType: validation.normalizedMimeType,
        fileSize: file.size,
        storageKey,
        storageProvider,
      });

      return toMedicalRecordDTO(created);
    } catch (error: unknown) {
      try {
        await this.deleteObjectStrict(storageKey, storageProvider);
      } catch (cleanupError: unknown) {
        logger.error(
          "[MedicalRecordService] Failed to rollback storage object after DB error",
          { storageKey, error: cleanupError }
        );
      }
      throw error;
    }
  }

  async getPatientRecords(
    patientId: string,
    query: MedicalRecordFilterQueryDTO
  ): Promise<PaginatedMedicalRecordsDTO> {
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      throw new ValidationError("Start date cannot be after end date.");
    }

    const { items, total, summary } =
      await this.medicalRecordRepository.findPaginatedByPatient(patientId, {
        page: query.page,
        limit: query.limit,
        category: query.category,
        startDate: query.startDate
          ? parseDateOnlyUTC(query.startDate)
          : undefined,
        endDate: query.endDate ? parseEndOfDateUTC(query.endDate) : undefined,
        search: query.search?.trim() || undefined,
        sort: query.sort,
      });

    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

    return {
      items: items.map(toMedicalRecordDTO),
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPrevPage: query.page > 1,
      },
      summary,
    };
  }

  async getPatientRecordsForDoctor(
    doctorId: string,
    patientId: string,
    query: MedicalRecordFilterQueryDTO
  ): Promise<PaginatedMedicalRecordsDTO> {
    await this.verifyDoctorPatientAccess(doctorId, patientId);
    return await this.getPatientRecords(patientId, query);
  }

  async getRecordById(
    requester: RecordRequester,
    recordId: string
  ): Promise<MedicalRecordDTO> {
    const record = await this.medicalRecordRepository.findById(recordId);
    if (!record) {
      throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
    }

    await this.authorizeRecordRead(record, requester);
    return toMedicalRecordDTO(record);
  }

  async getRecordFile(
    requester: RecordRequester,
    recordId: string
  ): Promise<MedicalRecordFileStreamDTO> {
    const record = await this.medicalRecordRepository.findById(recordId);
    if (!record) {
      throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
    }

    await this.authorizeRecordRead(record, requester);

    try {
      const stored = await this.getObjectStream(
        record.storageKey,
        record.storageProvider
      );

      return {
        stream: stored.stream,
        mimeType: record.mimeType,
        fileName: record.originalFileName || record.fileName,
        fileSize: stored.contentLength ?? record.fileSize,
      };
    } catch (error: unknown) {
      logger.error("[MedicalRecordService] Failed to retrieve stored file", {
        recordId,
        error,
      });
      throw new NotFoundError(HttpResponse.MEDICAL_RECORD_FILE_MISSING);
    }
  }

  async getRecordSignedUrl(
    requester: RecordRequester,
    recordId: string,
    disposition: "inline" | "attachment"
  ): Promise<{ url: string; expiresIn: number }> {
    const record = await this.medicalRecordRepository.findById(recordId);
    if (!record) {
      throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
    }

    await this.authorizeRecordRead(record, requester);

    const expiresIn = 120;
    const url = await this.getSignedObjectUrl(
      record.storageKey,
      record.storageProvider,
      disposition,
      record.originalFileName || record.fileName,
      record.mimeType,
      expiresIn
    );

    if (!url) {
      throw new AppError(
        "Signed URLs are only available when cloud storage is enabled.",
        HttpStatus.BAD_REQUEST
      );
    }

    return { url, expiresIn };
  }

  async deleteRecord(patientId: string, recordId: string): Promise<void> {
    const existing = await this.medicalRecordRepository.findByIdForPatient(
      recordId,
      patientId
    );

    if (!existing) {
      throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
    }

    try {
      await this.deleteObjectStrict(
        existing.storageKey,
        existing.storageProvider
      );
    } catch (error: unknown) {
      logger.error(
        "[MedicalRecordService] Aborting DB deletion because storage deletion failed",
        { recordId, storageProvider: existing.storageProvider, error }
      );
      throw new AppError(
        "Unable to delete stored document file right now. Please try again.",
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }

    const deleted = await this.medicalRecordRepository.deleteByIdForPatient(
      recordId,
      patientId
    );

    if (!deleted) {
      throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
    }
  }
}
