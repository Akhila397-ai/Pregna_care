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
import crypto from "node:crypto";
import { injectable, inject, optional } from "inversify";
import { Types } from "mongoose";
import { TYPES } from "../../../container/types.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError, } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import { MAX_REPORT_FILES, validateMedicalRecordFile, } from "../../../utils/s3Upload.js";
import { toTestRequestDTO } from "../../../mapper/testRequest.mapper.js";
const parseDateOnlyUTC = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);
const mapRequestCategoryToRecordCategory = (category) => {
    switch (category) {
        case "blood_test":
            return "blood_test";
        case "ultrasound_scan":
            return "ultrasound";
        case "urine_test":
        case "other":
        default:
            return "lab_report";
    }
};
const extractId = (ref) => {
    if (typeof ref === "object" && ref !== null && "_id" in ref) {
        return String(ref._id);
    }
    return String(ref ?? "");
};
let TestRequestService = class TestRequestService {
    testRequestRepository;
    primaryDoctorRepository;
    userRepository;
    pushSubscriptionService;
    medicalRecordService;
    notificationService;
    medicalRecordRepository;
    constructor(testRequestRepository, primaryDoctorRepository, userRepository, pushSubscriptionService, medicalRecordService, notificationService, medicalRecordRepository) {
        this.testRequestRepository = testRequestRepository;
        this.primaryDoctorRepository = primaryDoctorRepository;
        this.userRepository = userRepository;
        this.pushSubscriptionService = pushSubscriptionService;
        this.medicalRecordService = medicalRecordService;
        this.notificationService = notificationService;
        this.medicalRecordRepository = medicalRecordRepository;
    }
    async verifyActivePrimaryDoctor(doctorId, patientId) {
        const relationship = await this.primaryDoctorRepository.findActiveRelationshipForDoctorAndPatient(doctorId, patientId);
        if (!relationship) {
            throw new ForbiddenError(HttpResponse.TEST_REQUEST_ACCESS_DENIED);
        }
        return relationship._id.toString();
    }
    async notifyUserSafely(userId, title, body, url, options) {
        if (this.notificationService && options?.type) {
            const result = await this.notificationService.notifyUser({
                userId,
                type: options.type,
                title,
                message: body,
                url,
                metadata: options.metadata,
                pushTitle: title,
                pushBody: options.pushBody ?? body,
            });
            return result.pushDelivered;
        }
        if (!this.pushSubscriptionService) {
            return false;
        }
        try {
            await this.pushSubscriptionService.sendNotification(userId, {
                title,
                body: options?.pushBody ?? body,
                url,
            });
            return true;
        }
        catch (error) {
            logger.warn("[TestRequestService] Push notification skipped or failed (non-blocking)", {
                userId,
                reason: error instanceof Error ? error.message : String(error),
            });
            return false;
        }
    }
    async createTestRequests(doctorId, dto) {
        const patient = await this.userRepository.findById(dto.patientId);
        if (!patient) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        const primaryRelationshipId = await this.verifyActivePrimaryDoctor(doctorId, dto.patientId);
        const trimmedKey = dto.idempotencyKey?.trim();
        if (trimmedKey) {
            const existingBatch = await this.testRequestRepository.findByIdempotencyKey(doctorId, dto.patientId, trimmedKey);
            if (existingBatch.length > 0) {
                return {
                    orderGroupId: existingBatch[0].orderGroupId,
                    requests: existingBatch.map((doc) => toTestRequestDTO(doc)),
                    notified: false,
                    deduplicated: true,
                };
            }
        }
        for (const item of dto.items) {
            const normalized = item.testName.trim().toLowerCase();
            const duplicate = await this.testRequestRepository.findActiveDuplicate(dto.patientId, normalized, parseDateOnlyUTC(item.requestedDate));
            if (duplicate) {
                throw new ConflictError(`An active request for "${item.testName.trim()}" on ${item.requestedDate} already exists for this patient.`);
            }
        }
        const orderGroupId = crypto.randomUUID();
        const repoItems = dto.items.map((item) => ({
            patientId: dto.patientId,
            doctorId,
            primaryDoctorRelationshipId: primaryRelationshipId,
            createdBy: doctorId,
            orderGroupId,
            idempotencyKey: trimmedKey,
            testName: item.testName.trim(),
            normalizedTestName: item.testName.trim().toLowerCase(),
            category: item.category,
            priority: item.priority ?? "routine",
            fastingRequired: Boolean(item.fastingRequired),
            instructions: item.instructions?.trim() || undefined,
            requestedDate: parseDateOnlyUTC(item.requestedDate),
            dueDate: item.dueDate ? parseDateOnlyUTC(item.dueDate) : null,
            notes: item.notes?.trim() || undefined,
            status: "REQUESTED",
        }));
        const createdDocs = await this.testRequestRepository.createMany(repoItems);
        const mapped = createdDocs.map((doc) => toTestRequestDTO(doc));
        const hasUrgent = mapped.some((r) => r.priority === "urgent");
        const doctorLabel = mapped[0]?.doctorName
            ? `Dr. ${mapped[0].doctorName}`
            : "Your primary doctor";
        const title = hasUrgent
            ? "Urgent Investigation Requested"
            : mapped.length === 1
                ? `New Test Requested: ${mapped[0].testName}`
                : `${mapped.length} New Tests & Scans Requested`;
        const namesPreview = mapped
            .slice(0, 3)
            .map((r) => r.testName)
            .join(", ");
        const suffix = mapped.length > 3 ? ` and ${mapped.length - 3} more` : "";
        const body = `${doctorLabel} requested ${namesPreview}${suffix}. Open Tests & Scans for instructions and due dates.`;
        const notified = await this.notifyUserSafely(dto.patientId, title, body, "/dashboard/tests-scans", {
            type: "TEST_REQUESTED",
            pushBody: `${doctorLabel} requested a new investigation. Open PregnaCare Tests & Scans for details.`,
            metadata: {
                testRequestId: mapped[0]?.id,
                patientId: dto.patientId,
                doctorId,
            },
        });
        return {
            orderGroupId,
            requests: mapped,
            notified,
            deduplicated: false,
        };
    }
    async getTestRequests(requester, query) {
        let patientIdFilter = query.patientId;
        let doctorIdFilter;
        if (requester.role === "user") {
            patientIdFilter = requester.userId;
        }
        else if (requester.role === "doctor") {
            doctorIdFilter = requester.userId;
            if (patientIdFilter) {
                await this.verifyActivePrimaryDoctor(requester.userId, patientIdFilter);
            }
        }
        else {
            throw new ForbiddenError(HttpResponse.TEST_REQUEST_ACCESS_DENIED);
        }
        const { items, total, summary } = await this.testRequestRepository.findPaginated({
            page: query.page,
            limit: query.limit,
            patientId: patientIdFilter,
            doctorId: doctorIdFilter,
            category: query.category,
            priority: query.priority,
            status: query.status,
            sort: query.sort,
        });
        const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
        const forPatient = requester.role === "user";
        return {
            items: items.map((doc) => toTestRequestDTO(doc, { forPatient })),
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
    async getTestRequestById(requester, requestId) {
        const existing = await this.testRequestRepository.findById(requestId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        const doctorId = extractId(existing.doctorId);
        if (requester.role === "user") {
            if (patientId !== requester.userId) {
                throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
            }
            return toTestRequestDTO(existing, { forPatient: true });
        }
        if (requester.role === "doctor") {
            if (doctorId !== requester.userId) {
                throw new ForbiddenError(HttpResponse.TEST_REQUEST_ACCESS_DENIED);
            }
            await this.verifyActivePrimaryDoctor(requester.userId, patientId);
            return toTestRequestDTO(existing);
        }
        throw new ForbiddenError(HttpResponse.TEST_REQUEST_ACCESS_DENIED);
    }
    async cancelTestRequest(doctorId, requestId, dto) {
        const existing = await this.testRequestRepository.findById(requestId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
        }
        const ownerDoctorId = extractId(existing.doctorId);
        const patientId = extractId(existing.patientId);
        if (ownerDoctorId !== doctorId) {
            throw new ForbiddenError(HttpResponse.TEST_REQUEST_ACCESS_DENIED);
        }
        await this.verifyActivePrimaryDoctor(doctorId, patientId);
        if (existing.status === "CANCELLED") {
            throw new ConflictError("This test request has already been cancelled.");
        }
        if (existing.status !== "REQUESTED" &&
            existing.status !== "AWAITING_REPORT") {
            throw new ConflictError(`Cannot cancel a request with status ${existing.status}.`);
        }
        const cancelled = await this.testRequestRepository.cancelRequest(requestId, doctorId, dto.cancelReason);
        if (!cancelled) {
            throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
        }
        const mapped = toTestRequestDTO(cancelled);
        await this.notifyUserSafely(patientId, `Investigation Cancelled: ${mapped.testName}`, dto.cancelReason?.trim()
            ? `Your doctor cancelled the request for ${mapped.testName}. Reason: ${dto.cancelReason.trim()}`
            : `Your doctor cancelled the request for ${mapped.testName}.`, "/dashboard/tests-scans");
        return mapped;
    }
    async submitReport(patientId, requestId, dto, fileOrFiles) {
        if (!this.medicalRecordService) {
            throw new Error("MedicalRecordService is not configured.");
        }
        const files = Array.isArray(fileOrFiles)
            ? fileOrFiles
            : fileOrFiles
                ? [fileOrFiles]
                : [];
        if (files.length === 0) {
            throw new ValidationError("Please select at least one report document to upload.");
        }
        if (files.length > MAX_REPORT_FILES) {
            throw new ValidationError(`You can upload at most ${MAX_REPORT_FILES} report files per investigation.`);
        }
        const existing = await this.testRequestRepository.findById(requestId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
        }
        const ownerPatientId = extractId(existing.patientId);
        if (ownerPatientId !== patientId) {
            throw new ForbiddenError("You can only upload reports for your own requested investigations.");
        }
        if (existing.status === "CANCELLED") {
            throw new ConflictError("Cannot upload a report for a cancelled investigation request.");
        }
        const isAdditionalInfoResubmission = existing.status === "ADDITIONAL_INFO_REQUIRED";
        if (existing.status !== "REQUESTED" &&
            existing.status !== "AWAITING_REPORT" &&
            !isAdditionalInfoResubmission) {
            throw new ConflictError("A report has already been submitted for this investigation request.");
        }
        // Validate all attachments before persisting anything to private storage
        for (const file of files) {
            const check = validateMedicalRecordFile(file);
            if (!check.valid) {
                throw new ValidationError(check.error || "Please upload valid PDF, JPG, JPEG, or PNG files.");
            }
        }
        const requestingDoctorId = extractId(existing.doctorId);
        const uploadedRecords = [];
        try {
            for (let i = 0; i < files.length; i++) {
                const attachmentTitle = files.length > 1
                    ? `${existing.testName} (${i + 1}/${files.length})`
                    : existing.testName;
                const uploaded = await this.medicalRecordService.uploadRecord(patientId, {
                    title: attachmentTitle.slice(0, 120),
                    category: mapRequestCategoryToRecordCategory(existing.category),
                    documentDate: dto.reportDate,
                    description: dto.patientNotes?.trim() || undefined,
                    testRequestId: existing._id.toString(),
                    doctorId: requestingDoctorId,
                    reviewStatus: "pending_review",
                }, files[i]);
                uploadedRecords.push(uploaded);
            }
            const reportEntries = uploadedRecords.map((rec) => ({
                medicalRecordId: existing._id && rec.id ? rec.id : undefined,
                fileName: rec.fileName,
                originalFileName: rec.originalFileName,
                mimeType: rec.mimeType,
                fileSize: rec.fileSize,
                reportDate: parseDateOnlyUTC(dto.reportDate),
                uploadedAt: new Date(rec.uploadDate),
                patientNotes: dto.patientNotes?.trim() || undefined,
            }));
            const updatedRequest = await this.testRequestRepository.markReportSubmitted(requestId, patientId, {
                medicalRecordId: uploadedRecords[0].id,
                medicalRecordIds: uploadedRecords.map((r) => r.id),
                submittedReport: reportEntries[0],
                submittedReports: reportEntries,
                appendToExisting: isAdditionalInfoResubmission,
            });
            if (!updatedRequest) {
                throw new ConflictError("This investigation request is no longer awaiting a report upload.");
            }
            const mapped = toTestRequestDTO(updatedRequest);
            const patientLabel = mapped.patientName || "Your patient";
            const uploadDateLabel = uploadedRecords[0].uploadDate.slice(0, 10);
            const fileSummary = uploadedRecords.length === 1
                ? uploadedRecords[0].originalFileName
                : `${uploadedRecords.length} report attachments`;
            await this.notifyUserSafely(requestingDoctorId, `Report Submitted: ${mapped.testName}`, `${patientLabel} uploaded ${fileSummary} on ${uploadDateLabel}.`, `/doctor/patients/${patientId}`, {
                type: "TEST_REPORT_SUBMITTED",
                metadata: {
                    testRequestId: mapped.id,
                    patientId,
                    doctorId: requestingDoctorId,
                },
            });
            return mapped;
        }
        catch (error) {
            if (uploadedRecords.length > 0) {
                await Promise.allSettled(uploadedRecords.map(async (rec) => {
                    try {
                        await this.medicalRecordService.deleteRecord(patientId, rec.id);
                    }
                    catch (rollbackError) {
                        logger.error("[TestRequestService] Failed to rollback MedicalRecord after upload error", { requestId, medicalRecordId: rec.id, rollbackError });
                    }
                }));
            }
            throw error;
        }
    }
    async reviewTestRequest(doctorId, requestId, dto) {
        if (!this.testRequestRepository.reviewReport) {
            throw new Error("TestRequestRepository.reviewReport is not configured.");
        }
        const existing = await this.testRequestRepository.findById(requestId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.TEST_REQUEST_NOT_FOUND);
        }
        const ownerDoctorId = extractId(existing.doctorId);
        const patientId = extractId(existing.patientId);
        if (ownerDoctorId !== doctorId) {
            throw new ForbiddenError(HttpResponse.TEST_REQUEST_ACCESS_DENIED);
        }
        const relationship = await this.primaryDoctorRepository.findActiveRelationshipForDoctorAndPatient(doctorId, patientId);
        if (!relationship) {
            throw new ForbiddenError(HttpResponse.TEST_REQUEST_ACCESS_DENIED);
        }
        if (relationship.shareMedicalRecordsConsent === false) {
            throw new ForbiddenError(HttpResponse.MEDICAL_RECORD_ACCESS_DENIED);
        }
        if (existing.status !== "REPORT_SUBMITTED" &&
            existing.status !== "ADDITIONAL_INFO_REQUIRED" &&
            existing.status !== "REVIEWED") {
            throw new ConflictError("Reports must be submitted before a doctor review can be recorded.");
        }
        const existingRecordIds = existing.medicalRecordIds && existing.medicalRecordIds.length > 0
            ? existing.medicalRecordIds
            : existing.medicalRecordId
                ? [existing.medicalRecordId]
                : [];
        if (existingRecordIds.length === 0) {
            throw new ConflictError("No submitted report attachments were found for this investigation.");
        }
        const isAdditionalInfo = dto.action === "request_additional_info";
        const reviewStatus = isAdditionalInfo
            ? "additional_info_required"
            : "reviewed";
        const nextStatus = isAdditionalInfo
            ? "ADDITIONAL_INFO_REQUIRED"
            : "REVIEWED";
        const sharedWithPatient = dto.sharedWithPatient !== undefined ? Boolean(dto.sharedWithPatient) : true;
        const now = new Date();
        const reviewPayload = {
            reviewStatus,
            clinicalObservations: dto.clinicalObservations?.trim() || undefined,
            findings: dto.findings?.trim() || undefined,
            recommendations: dto.recommendations?.trim() || undefined,
            additionalInstructions: dto.additionalInstructions?.trim() || undefined,
            additionalInfoMessage: isAdditionalInfo
                ? (dto.additionalInfoMessage || dto.additionalInstructions)?.trim()
                : undefined,
            additionalTestsRequired: Boolean(dto.additionalTestsRequired),
            followUpRecommended: Boolean(dto.followUpRecommended),
            sharedWithPatient,
            sharedAt: sharedWithPatient ? now : null,
            reviewedBy: new Types.ObjectId(doctorId),
            reviewedAt: now,
        };
        const updated = await this.testRequestRepository.reviewReport(requestId, doctorId, {
            status: nextStatus,
            review: reviewPayload,
            historyEntry: {
                ...reviewPayload,
                medicalRecordIds: existingRecordIds,
            },
        });
        if (!updated) {
            throw new ConflictError("This investigation request is not eligible for review.");
        }
        if (this.medicalRecordRepository?.updateReviewStatusByTestRequest) {
            await this.medicalRecordRepository.updateReviewStatusByTestRequest(requestId, reviewStatus === "reviewed" ? "reviewed" : "pending_review");
        }
        const mapped = toTestRequestDTO(updated);
        const doctorLabel = mapped.doctorName
            ? `Dr. ${mapped.doctorName.replace(/^Dr\.\s*/i, "")}`
            : "Your primary doctor";
        if (isAdditionalInfo) {
            await this.notifyUserSafely(patientId, `Additional Information Requested: ${mapped.testName}`, `${doctorLabel} requested additional report details for ${mapped.testName}. Open Tests & Scans to review and upload.`, "/dashboard/tests-scans", {
                type: "ADDITIONAL_INFO_REQUIRED",
                pushBody: `${doctorLabel} requested additional information for an investigation. Open PregnaCare Tests & Scans for details.`,
                metadata: {
                    testRequestId: mapped.id,
                    patientId,
                    doctorId,
                },
            });
        }
        else if (sharedWithPatient) {
            await this.notifyUserSafely(patientId, `Report Reviewed: ${mapped.testName}`, `${doctorLabel} has reviewed your ${mapped.testName} report and shared clinical feedback. Open Tests & Scans to view details.`, "/dashboard/tests-scans", {
                type: "REPORT_REVIEWED",
                pushBody: `${doctorLabel} reviewed your report and shared feedback. Open PregnaCare Tests & Scans to read it.`,
                metadata: {
                    testRequestId: mapped.id,
                    patientId,
                    doctorId,
                },
            });
        }
        return mapped;
    }
};
TestRequestService = __decorate([
    injectable(),
    __param(0, inject(TYPES.TestRequestRepository)),
    __param(1, inject(TYPES.PrimaryDoctorRepository)),
    __param(2, inject(TYPES.UserRepository)),
    __param(3, inject(TYPES.PushSubscriptionService)),
    __param(3, optional()),
    __param(4, inject(TYPES.MedicalRecordService)),
    __param(4, optional()),
    __param(5, inject(TYPES.NotificationService)),
    __param(5, optional()),
    __param(6, inject(TYPES.MedicalRecordRepository)),
    __param(6, optional()),
    __metadata("design:paramtypes", [Object, Object, Object, Object, Object, Object, Object])
], TestRequestService);
export { TestRequestService };
//# sourceMappingURL=testRequest.service.js.map