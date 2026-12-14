var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import "reflect-metadata";
import { injectable, inject } from "inversify";
import path from "node:path";
import { TYPES } from "../../../container/types.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { AppError, ForbiddenError, NotFoundError, ValidationError, } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import { generateMedicalRecordStorageKey, validateMedicalRecordFile, } from "../../../utils/s3Upload.js";
import { toMedicalRecordDTO } from "../../../mapper/medicalRecord.mapper.js";
const parseDateOnlyUTC = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);
const parseEndOfDateUTC = (dateStr) => new Date(`${dateStr}T23:59:59.999Z`);
const extractRefId = (value) => {
    if (typeof value === "object" && value !== null && "_id" in value) {
        return String(value._id);
    }
    return String(value ?? "");
};
let MedicalRecordService = class MedicalRecordService {
    medicalRecordRepository;
    primaryDoctorRepository;
    appointmentRepository;
    storageService;
    constructor(medicalRecordRepository, primaryDoctorRepository, appointmentRepository, storageService) {
        this.medicalRecordRepository = medicalRecordRepository;
        this.primaryDoctorRepository = primaryDoctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.storageService = storageService;
    }
    async uploadObject(buffer, key, mimetype) {
        return await this.storageService.uploadPrivateObject(buffer, key, mimetype);
    }
    async getObjectStream(key, provider) {
        return await this.storageService.getPrivateObjectStream(key, provider);
    }
    async getSignedObjectUrl(key, provider, disposition, fileName, mimeType, expiresIn = 120) {
        const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "document";
        return await this.storageService.getSignedUrl(key, {
            expiresIn,
            contentDisposition: `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(safeAscii)}`,
            contentType: mimeType,
        }, provider);
    }
    async deleteObjectStrict(key, provider) {
        await this.storageService.deleteObjectStrict(key, provider);
    }
    async verifyDoctorPatientAccess(doctorId, patientId) {
        const activePrimary = await this.primaryDoctorRepository.findActiveRelationship(patientId);
        if (activePrimary &&
            extractRefId(activePrimary.doctorId) === doctorId.toString() &&
            activePrimary.shareMedicalRecordsConsent !== false) {
            return;
        }
        const appointments = await this.appointmentRepository.findDoctorAppointments(doctorId);
        const hasAuthorizedAppointment = appointments.some((apt) => extractRefId(apt.patientId) === patientId.toString() &&
            (apt.status === "scheduled" || apt.status === "completed"));
        if (!hasAuthorizedAppointment) {
            throw new ForbiddenError(HttpResponse.MEDICAL_RECORD_ACCESS_DENIED);
        }
    }
    async authorizeRecordRead(record, requester) {
        const ownerId = record.patientId.toString();
        if (requester.role === "user") {
            if (ownerId !== requester.userId) {
                throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
            }
            return;
        }
        if (requester.role === "doctor") {
            const activePrimary = await this.primaryDoctorRepository.findActiveRelationship(ownerId);
            if (activePrimary &&
                extractRefId(activePrimary.doctorId) === requester.userId) {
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
    async uploadRecord(patientId, input, file) {
        const validation = validateMedicalRecordFile(file);
        if (!validation.valid ||
            !file ||
            !validation.normalizedMimeType ||
            !validation.sanitizedFileName) {
            throw new ValidationError(validation.error || "Please upload a valid PDF, JPG, or PNG file.");
        }
        const storageKey = generateMedicalRecordStorageKey(patientId, validation.normalizedMimeType);
        const storageProvider = await this.uploadObject(file.buffer, storageKey, validation.normalizedMimeType);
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
        }
        catch (error) {
            try {
                await this.deleteObjectStrict(storageKey, storageProvider);
            }
            catch (cleanupError) {
                logger.error("[MedicalRecordService] Failed to rollback storage object after DB error", { storageKey, error: cleanupError });
            }
            throw error;
        }
    }
    async getPatientRecords(patientId, query) {
        if (query.startDate && query.endDate && query.startDate > query.endDate) {
            throw new ValidationError("Start date cannot be after end date.");
        }
        const { items, total, summary } = await this.medicalRecordRepository.findPaginatedByPatient(patientId, {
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
    async getPatientRecordsForDoctor(doctorId, patientId, query) {
        await this.verifyDoctorPatientAccess(doctorId, patientId);
        return await this.getPatientRecords(patientId, query);
    }
    async getRecordById(requester, recordId) {
        const record = await this.medicalRecordRepository.findById(recordId);
        if (!record) {
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
        }
        await this.authorizeRecordRead(record, requester);
        return toMedicalRecordDTO(record);
    }
    async getRecordFile(requester, recordId) {
        const record = await this.medicalRecordRepository.findById(recordId);
        if (!record) {
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
        }
        await this.authorizeRecordRead(record, requester);
        try {
            const stored = await this.getObjectStream(record.storageKey, record.storageProvider);
            return {
                stream: stored.stream,
                mimeType: record.mimeType,
                fileName: record.originalFileName || record.fileName,
                fileSize: stored.contentLength ?? record.fileSize,
            };
        }
        catch (error) {
            logger.error("[MedicalRecordService] Failed to retrieve stored file", {
                recordId,
                error,
            });
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_FILE_MISSING);
        }
    }
    async getRecordSignedUrl(requester, recordId, disposition) {
        const record = await this.medicalRecordRepository.findById(recordId);
        if (!record) {
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
        }
        await this.authorizeRecordRead(record, requester);
        const expiresIn = 120;
        const url = await this.getSignedObjectUrl(record.storageKey, record.storageProvider, disposition, record.originalFileName || record.fileName, record.mimeType, expiresIn);
        if (!url) {
            throw new AppError("Signed URLs are only available when cloud storage is enabled.", HttpStatus.BAD_REQUEST);
        }
        return { url, expiresIn };
    }
    async deleteRecord(patientId, recordId) {
        const existing = await this.medicalRecordRepository.findByIdForPatient(recordId, patientId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
        }
        try {
            await this.deleteObjectStrict(existing.storageKey, existing.storageProvider);
        }
        catch (error) {
            logger.error("[MedicalRecordService] Aborting DB deletion because storage deletion failed", { recordId, storageProvider: existing.storageProvider, error });
            throw new AppError("Unable to delete stored document file right now. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        const deleted = await this.medicalRecordRepository.deleteByIdForPatient(recordId, patientId);
        if (!deleted) {
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_NOT_FOUND);
        }
    }
};
MedicalRecordService = __decorate([
    injectable(),
    __param(0, inject(TYPES.MedicalRecordRepository)),
    __param(1, inject(TYPES.PrimaryDoctorRepository)),
    __param(2, inject(TYPES.AppointmentRepository)),
    __param(3, inject(TYPES.StorageService)),
    __metadata("design:paramtypes", [Object, Object, Object, Object])
], MedicalRecordService);
export { MedicalRecordService };
//# sourceMappingURL=medicalRecord.service.js.map