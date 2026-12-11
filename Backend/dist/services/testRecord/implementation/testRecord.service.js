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
import { generateS3Key, validateMedicalRecordFile, } from "../../../utils/s3Upload.js";
import { toAdminTestMonitorItemDTO, toTestRecordDTO, } from "../../../mapper/testRecord.mapper.js";
const parseDateOnlyUTC = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);
const parseEndOfDateUTC = (dateStr) => new Date(`${dateStr}T23:59:59.999Z`);
const extractId = (ref) => {
    if (typeof ref === "object" && ref !== null && "_id" in ref) {
        return String(ref._id);
    }
    return String(ref ?? "");
};
const calculateWeekFromLmp = (lmpDate) => {
    if (!lmpDate)
        return undefined;
    const diffDays = Math.max(0, Math.floor((Date.now() - new Date(lmpDate).getTime()) / (1000 * 60 * 60 * 24)));
    return Math.floor(diffDays / 7);
};
const buildScheduleTitle = (testName, hospitalName) => {
    const full = `${testName.trim()} (${hospitalName.trim()})`;
    return full.length > 100 ? full.slice(0, 97).trimEnd() + "..." : full;
};
const buildScheduleNotes = (instructions, description) => {
    const combined = [instructions?.trim(), description?.trim()]
        .filter(Boolean)
        .join(" — ");
    if (!combined)
        return undefined;
    return combined.length > 500 ? combined.slice(0, 497) + "..." : combined;
};
let TestRecordService = class TestRecordService {
    testRecordRepository;
    primaryDoctorRepository;
    appointmentRepository;
    scheduleRepository;
    userRepository;
    storageService;
    constructor(testRecordRepository, primaryDoctorRepository, appointmentRepository, scheduleRepository, userRepository, storageService) {
        this.testRecordRepository = testRecordRepository;
        this.primaryDoctorRepository = primaryDoctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.scheduleRepository = scheduleRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
    }
    async verifyDoctorPatientAccess(doctorId, patientId) {
        const activePrimary = await this.primaryDoctorRepository.findActiveRelationship(patientId);
        if (activePrimary && extractId(activePrimary.doctorId) === doctorId) {
            return;
        }
        const appointments = await this.appointmentRepository.findDoctorAppointments(doctorId);
        const hasAuthorizedAppointment = appointments.some((apt) => extractId(apt.patientId) === patientId &&
            (apt.status === "scheduled" || apt.status === "completed"));
        if (!hasAuthorizedAppointment) {
            throw new ForbiddenError(HttpResponse.TEST_ACCESS_DENIED);
        }
    }
    async authorizeTestRead(test, requester) {
        const patientId = extractId(test.patientId);
        if (requester.role === "user") {
            if (patientId !== requester.userId) {
                throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
            }
            return;
        }
        if (requester.role === "doctor") {
            if (extractId(test.doctorId) === requester.userId) {
                return;
            }
            await this.verifyDoctorPatientAccess(requester.userId, patientId);
            return;
        }
        throw new ForbiddenError(HttpResponse.TEST_ACCESS_DENIED);
    }
    async createLinkedScheduleItem(patientId, testName, hospitalName, testDate, testTime, instructions, description, reminder) {
        const scheduleItem = await this.scheduleRepository.createitem({
            userId: patientId,
            title: buildScheduleTitle(testName, hospitalName),
            category: "test_scan",
            date: testDate,
            time: testTime,
            notes: buildScheduleNotes(instructions, description),
            reminder: {
                enabled: reminder.enabled,
                reminderTime: reminder.enabled
                    ? reminder.reminderTime || "08:00"
                    : undefined,
            },
            recurrence: { frequency: "none" },
            source: "doctor",
        });
        return scheduleItem._id.toString();
    }
    async syncScheduleItemOnUpdate(existing, nextStatus, nextTitle, nextHospital, nextDateStr, nextTime, nextInstructions, nextDescription, nextReminder, reminderScheduleChanged) {
        const patientId = extractId(existing.patientId);
        const currentScheduleId = existing.scheduleItemId
            ? existing.scheduleItemId.toString()
            : null;
        if (nextStatus === "cancelled") {
            if (currentScheduleId) {
                await this.scheduleRepository.deleteItem(currentScheduleId, patientId);
            }
            return null;
        }
        if (nextStatus === "completed" || nextStatus === "results_available") {
            if (currentScheduleId) {
                await this.scheduleRepository.setCompleted(currentScheduleId, patientId, true);
            }
            return currentScheduleId;
        }
        // Status is "scheduled"
        if (!currentScheduleId) {
            return await this.createLinkedScheduleItem(patientId, nextTitle, nextHospital, nextDateStr, nextTime, nextInstructions, nextDescription, nextReminder);
        }
        await this.scheduleRepository.updateItem(currentScheduleId, patientId, {
            title: buildScheduleTitle(nextTitle, nextHospital),
            date: nextDateStr,
            time: nextTime ?? null,
            notes: buildScheduleNotes(nextInstructions, nextDescription) ?? null,
            reminder: {
                enabled: nextReminder.enabled,
                reminderTime: nextReminder.enabled
                    ? nextReminder.reminderTime || "08:00"
                    : undefined,
            },
            resetReminderDelivery: reminderScheduleChanged,
        });
        if (existing.status === "completed" ||
            existing.status === "results_available") {
            await this.scheduleRepository.setCompleted(currentScheduleId, patientId, false);
        }
        return currentScheduleId;
    }
    async getAssignedPatients(doctorId) {
        const [primaryRels, appointments] = await Promise.all([
            this.primaryDoctorRepository.findRequestsForDoctor(doctorId, "active"),
            this.appointmentRepository.findDoctorAppointments(doctorId),
        ]);
        const patientMap = new Map();
        for (const rel of primaryRels) {
            const pObj = rel.patientId;
            const id = extractId(rel.patientId);
            if (!id)
                continue;
            patientMap.set(id, {
                id,
                name: pObj?.fullName || pObj?.name || "Patient",
                email: pObj?.email,
                pregnancyWeek: calculateWeekFromLmp(pObj?.lmpDate),
                relationshipType: "primary",
            });
        }
        for (const apt of appointments) {
            if (apt.status !== "scheduled" && apt.status !== "completed")
                continue;
            const pObj = apt.patientId;
            const id = extractId(apt.patientId);
            if (!id)
                continue;
            const existing = patientMap.get(id);
            if (existing) {
                if (existing.relationshipType === "primary") {
                    existing.relationshipType = "both";
                }
            }
            else {
                patientMap.set(id, {
                    id,
                    name: pObj?.fullName || pObj?.name || "Patient",
                    email: pObj?.email,
                    pregnancyWeek: calculateWeekFromLmp(pObj?.lmpDate),
                    relationshipType: "appointment",
                });
            }
        }
        return Array.from(patientMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    }
    async createTest(doctorId, dto) {
        const patient = await this.userRepository.findById(dto.patientId);
        if (!patient) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        await this.verifyDoctorPatientAccess(doctorId, dto.patientId);
        const status = dto.status ?? "scheduled";
        const reminderEnabled = status === "scheduled" ? (dto.reminder?.enabled ?? true) : false;
        const reminderTime = reminderEnabled
            ? dto.reminder?.reminderTime || "08:00"
            : undefined;
        let scheduleItemId = null;
        if (status === "scheduled") {
            scheduleItemId = await this.createLinkedScheduleItem(dto.patientId, dto.testName, dto.hospitalName, dto.testDate, dto.testTime, dto.instructions, dto.description, { enabled: reminderEnabled, reminderTime });
        }
        try {
            const created = await this.testRecordRepository.createTest({
                patientId: dto.patientId,
                doctorId,
                appointmentId: dto.appointmentId,
                scheduleItemId,
                testName: dto.testName.trim(),
                testType: dto.testType,
                testDate: parseDateOnlyUTC(dto.testDate),
                testTime: dto.testTime,
                hospitalName: dto.hospitalName.trim(),
                description: dto.description?.trim() || undefined,
                instructions: dto.instructions?.trim() || undefined,
                resultsSummary: dto.resultsSummary?.trim() || undefined,
                status,
                reminder: {
                    enabled: reminderEnabled,
                    reminderTime,
                },
                notes: dto.notes?.trim() || undefined,
            });
            return toTestRecordDTO(created);
        }
        catch (error) {
            if (scheduleItemId) {
                await this.scheduleRepository
                    .deleteItem(scheduleItemId, dto.patientId)
                    .catch(() => { });
            }
            throw error;
        }
    }
    async getTests(requester, query) {
        if (query.startDate && query.endDate && query.startDate > query.endDate) {
            throw new ValidationError("Start date cannot be after end date.");
        }
        let patientIdFilter = query.patientId;
        let doctorIdFilter;
        if (requester.role === "user") {
            patientIdFilter = requester.userId;
        }
        else if (requester.role === "doctor") {
            if (patientIdFilter) {
                await this.verifyDoctorPatientAccess(requester.userId, patientIdFilter);
            }
            else {
                doctorIdFilter = requester.userId;
            }
        }
        else {
            throw new ForbiddenError(HttpResponse.TEST_ACCESS_DENIED);
        }
        const { items, total, summary } = await this.testRecordRepository.findPaginated({
            page: query.page,
            limit: query.limit,
            patientId: patientIdFilter,
            doctorId: doctorIdFilter,
            testType: query.testType,
            status: query.status,
            startDate: query.startDate ? parseDateOnlyUTC(query.startDate) : undefined,
            endDate: query.endDate ? parseEndOfDateUTC(query.endDate) : undefined,
            bucket: query.bucket,
            sort: query.sort,
        });
        const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
        return {
            items: items.map(toTestRecordDTO),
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
    async getTestById(requester, testId) {
        const test = await this.testRecordRepository.findById(testId);
        if (!test) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
        await this.authorizeTestRead(test, requester);
        return toTestRecordDTO(test);
    }
    async updateTest(doctorId, testId, dto) {
        const existing = await this.testRecordRepository.findById(testId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        await this.verifyDoctorPatientAccess(doctorId, patientId);
        const existingDateStr = existing.testDate.toISOString().slice(0, 10);
        const nextDateStr = dto.testDate ?? existingDateStr;
        const nextStatus = dto.status ?? existing.status;
        const nextTestName = dto.testName?.trim() ?? existing.testName;
        const nextHospital = dto.hospitalName?.trim() ?? existing.hospitalName;
        const nextTime = dto.testTime === null
            ? undefined
            : dto.testTime !== undefined
                ? dto.testTime
                : existing.testTime;
        const nextInstructions = dto.instructions === null
            ? undefined
            : dto.instructions !== undefined
                ? dto.instructions.trim() || undefined
                : existing.instructions;
        const nextDescription = dto.description === null
            ? undefined
            : dto.description !== undefined
                ? dto.description.trim() || undefined
                : existing.description;
        const nextReminder = nextStatus === "cancelled"
            ? { enabled: false, reminderTime: undefined }
            : dto.reminder !== undefined
                ? {
                    enabled: dto.reminder.enabled,
                    reminderTime: dto.reminder.enabled
                        ? dto.reminder.reminderTime ||
                            existing.reminder?.reminderTime ||
                            "08:00"
                        : undefined,
                }
                : {
                    enabled: existing.reminder?.enabled ?? true,
                    reminderTime: existing.reminder?.reminderTime,
                };
        const reminderScheduleChanged = nextDateStr !== existingDateStr ||
            nextReminder.enabled !== (existing.reminder?.enabled ?? false) ||
            nextReminder.reminderTime !== existing.reminder?.reminderTime;
        const nextScheduleItemId = await this.syncScheduleItemOnUpdate(existing, nextStatus, nextTestName, nextHospital, nextDateStr, nextTime, nextInstructions, nextDescription, nextReminder, reminderScheduleChanged);
        const updated = await this.testRecordRepository.updateById(testId, {
            testName: dto.testName?.trim(),
            testType: dto.testType,
            testDate: dto.testDate ? parseDateOnlyUTC(dto.testDate) : undefined,
            testTime: dto.testTime,
            hospitalName: dto.hospitalName?.trim(),
            description: dto.description === null
                ? null
                : dto.description !== undefined
                    ? dto.description.trim() || null
                    : undefined,
            instructions: dto.instructions === null
                ? null
                : dto.instructions !== undefined
                    ? dto.instructions.trim() || null
                    : undefined,
            resultsSummary: dto.resultsSummary === null
                ? null
                : dto.resultsSummary !== undefined
                    ? dto.resultsSummary.trim() || null
                    : undefined,
            status: dto.status,
            scheduleItemId: nextScheduleItemId,
            reminder: nextReminder,
            notes: dto.notes === null
                ? null
                : dto.notes !== undefined
                    ? dto.notes.trim() || null
                    : undefined,
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
        return toTestRecordDTO(updated);
    }
    async updateTestStatus(doctorId, testId, dto) {
        return await this.updateTest(doctorId, testId, {
            status: dto.status,
            resultsSummary: dto.resultsSummary,
            notes: dto.notes,
        });
    }
    async uploadReport(doctorId, testId, file) {
        const existing = await this.testRecordRepository.findById(testId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        await this.verifyDoctorPatientAccess(doctorId, patientId);
        const validation = validateMedicalRecordFile(file);
        if (!validation.valid ||
            !file ||
            !validation.normalizedMimeType ||
            !validation.sanitizedFileName) {
            throw new ValidationError(validation.error || "Please upload a valid PDF, JPG, or PNG report.");
        }
        const safePatientId = patientId.replace(/[^a-zA-Z0-9_-]/g, "");
        const fileKey = generateS3Key(`test-reports/${safePatientId}`, validation.normalizedMimeType);
        const storageProvider = await this.storageService.uploadPrivateObject(file.buffer, fileKey, validation.normalizedMimeType);
        const previousReport = existing.report;
        try {
            const updated = await this.testRecordRepository.setReport(testId, {
                fileName: path.basename(fileKey),
                originalFileName: validation.sanitizedFileName,
                fileKey,
                mimeType: validation.normalizedMimeType,
                fileSize: file.size,
                storageProvider,
                uploadedAt: new Date(),
            });
            if (!updated) {
                throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
            }
            if (previousReport?.fileKey && previousReport.fileKey !== fileKey) {
                await this.storageService
                    .deleteObjectStrict(previousReport.fileKey, previousReport.storageProvider)
                    .catch((cleanupErr) => {
                    logger.warn("[TestRecordService] Failed to delete replaced report object", { testId, error: cleanupErr });
                });
            }
            return toTestRecordDTO(updated);
        }
        catch (error) {
            await this.storageService
                .deleteObjectStrict(fileKey, storageProvider)
                .catch(() => { });
            throw error;
        }
    }
    async getReportFile(requester, testId) {
        const test = await this.testRecordRepository.findById(testId);
        if (!test) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
        await this.authorizeTestRead(test, requester);
        if (!test.report?.fileKey) {
            throw new NotFoundError(HttpResponse.TEST_REPORT_NOT_FOUND);
        }
        try {
            const stored = await this.storageService.getPrivateObjectStream(test.report.fileKey, test.report.storageProvider);
            return {
                stream: stored.stream,
                mimeType: test.report.mimeType,
                fileName: test.report.originalFileName || test.report.fileName,
                fileSize: stored.contentLength ?? test.report.fileSize,
            };
        }
        catch (error) {
            logger.error("[TestRecordService] Failed to fetch test report stream", {
                testId,
                error,
            });
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_FILE_MISSING);
        }
    }
    async getReportSignedUrl(requester, testId, disposition) {
        const test = await this.testRecordRepository.findById(testId);
        if (!test) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
        await this.authorizeTestRead(test, requester);
        if (!test.report?.fileKey) {
            throw new NotFoundError(HttpResponse.TEST_REPORT_NOT_FOUND);
        }
        const fileName = test.report.originalFileName || test.report.fileName;
        const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "report";
        const expiresIn = 120;
        const url = await this.storageService.getSignedUrl(test.report.fileKey, {
            expiresIn,
            contentDisposition: `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(safeAscii)}`,
            contentType: test.report.mimeType,
        }, test.report.storageProvider);
        if (!url || test.report.storageProvider === "local") {
            throw new AppError("Signed URLs are only available when cloud storage is enabled.", HttpStatus.BAD_REQUEST);
        }
        return { url, expiresIn };
    }
    async deleteTest(doctorId, testId) {
        const existing = await this.testRecordRepository.findById(testId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        await this.verifyDoctorPatientAccess(doctorId, patientId);
        if (existing.report?.fileKey) {
            try {
                await this.storageService.deleteObjectStrict(existing.report.fileKey, existing.report.storageProvider);
            }
            catch (error) {
                logger.error("[TestRecordService] Aborting test deletion because report file deletion failed", { testId, error });
                throw new AppError("Unable to delete attached report file right now. Please try again.", HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
        if (existing.scheduleItemId) {
            await this.scheduleRepository
                .deleteItem(existing.scheduleItemId.toString(), patientId)
                .catch(() => { });
        }
        const deleted = await this.testRecordRepository.softDeleteById(testId);
        if (!deleted) {
            throw new NotFoundError(HttpResponse.TEST_NOT_FOUND);
        }
    }
    async getAdminOverview() {
        const data = await this.testRecordRepository.getAdminOverview(15);
        return {
            summary: data.summary,
            byType: data.byType,
            recentRecords: data.recentRecords.map(toAdminTestMonitorItemDTO),
        };
    }
};
TestRecordService = __decorate([
    injectable(),
    __param(0, inject(TYPES.TestRecordRepository)),
    __param(1, inject(TYPES.PrimaryDoctorRepository)),
    __param(2, inject(TYPES.AppointmentRepository)),
    __param(3, inject(TYPES.ScheduleRepository)),
    __param(4, inject(TYPES.UserRepository)),
    __param(5, inject(TYPES.StorageService)),
    __metadata("design:paramtypes", [Object, Object, Object, Object, Object, Object])
], TestRecordService);
export { TestRecordService };
//# sourceMappingURL=testRecord.service.js.map