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
import { injectable, inject, optional } from "inversify";
import path from "node:path";
import { Readable } from "node:stream";
import { Types } from "mongoose";
import { TYPES } from "../../../container/types.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { AppError, ForbiddenError, NotFoundError, ValidationError, } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import { generateS3Key, validateMedicalRecordFile, } from "../../../utils/s3Upload.js";
import { toAppointmentDTO } from "../../../mapper/doctor.mapper.js";
import { toConsultationNoteDTO, toFollowUpRecommendationDTO, toPrescriptionDTO, } from "../../../mapper/care.mapper.js";
import { ACTIVE_BOOKED_APPOINTMENT_STATUSES, } from "../../../models/appointment.model.js";
import { buildPrescriptionPdfBuffer } from "../../../utils/prescriptionPdf.js";
import { buildUnifiedCareTimeline } from "./careTimeline.helper.js";
const extractId = (ref) => {
    if (typeof ref === "object" && ref !== null && "_id" in ref) {
        return String(ref._id);
    }
    return String(ref ?? "");
};
const parseDateOnlyUTC = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);
const toDateYmdUTC = (d) => d.toISOString().slice(0, 10);
const buildFollowUpScheduleTitle = (title) => {
    const clean = title.trim();
    const prefixed = clean.toLowerCase().startsWith("follow-up")
        ? clean
        : `Follow-Up: ${clean}`;
    return prefixed.length > 100
        ? prefixed.slice(0, 97).trimEnd() + "..."
        : prefixed;
};
let CareService = class CareService {
    careRepository;
    primaryDoctorRepository;
    appointmentRepository;
    doctorRepository;
    testRecordRepository;
    scheduleRepository;
    userRepository;
    storageService;
    notificationService;
    testRequestRepository;
    medicalRecordRepository;
    constructor(careRepository, primaryDoctorRepository, appointmentRepository, doctorRepository, testRecordRepository, scheduleRepository, userRepository, storageService, notificationService, testRequestRepository, medicalRecordRepository) {
        this.careRepository = careRepository;
        this.primaryDoctorRepository = primaryDoctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.testRecordRepository = testRecordRepository;
        this.scheduleRepository = scheduleRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.notificationService = notificationService;
        this.testRequestRepository = testRequestRepository;
        this.medicalRecordRepository = medicalRecordRepository;
    }
    // ── Shared Authorization & Schedule Sync Helpers ─────────
    async verifyDoctorPatientAccess(doctorId, patientId) {
        const activePrimary = await this.primaryDoctorRepository.findActiveRelationship(patientId);
        if (activePrimary && extractId(activePrimary.doctorId) === doctorId) {
            return;
        }
        const appointments = await this.appointmentRepository.findDoctorAppointments(doctorId);
        const hasAppointment = appointments.some((apt) => extractId(apt.patientId) === patientId &&
            (apt.status === "scheduled" || apt.status === "completed"));
        if (!hasAppointment) {
            throw new ForbiddenError(HttpResponse.CARE_ACCESS_DENIED);
        }
    }
    async ensurePatientExists(patientId) {
        const patient = await this.userRepository.findById(patientId);
        if (!patient) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
    }
    async getDoctorActorInfo(doctorId) {
        const doctorApp = await this.doctorRepository
            .findApplicationByUserId(doctorId)
            .catch(() => null);
        const appObj = doctorApp?.application;
        return {
            doctorApplicationId: appObj?._id ? String(appObj._id) : null,
            doctorName: appObj?.fullName || "Your doctor",
        };
    }
    async sendCareNotification(params) {
        if (!this.notificationService)
            return;
        try {
            await this.notificationService.notifyUser({
                userId: params.userId,
                type: params.type,
                title: params.title,
                message: params.message,
                url: "/dashboard/care",
                metadata: params.metadata,
                sendPush: true,
                pushTitle: params.pushTitle,
                pushBody: params.pushBody,
            });
        }
        catch (error) {
            logger.warn("[CareService] Care notification failed (non-blocking)", {
                type: params.type,
                error,
            });
        }
    }
    mapMedicationInput(m) {
        return {
            medicationName: m.medicationName.trim(),
            dosage: m.dosage.trim(),
            frequency: m.frequency.trim(),
            route: m.route ?? "oral",
            duration: m.duration.trim(),
            startDate: m.startDate ? parseDateOnlyUTC(m.startDate) : undefined,
            endDate: m.endDate ? parseDateOnlyUTC(m.endDate) : undefined,
            mealTiming: m.mealTiming ?? "anytime",
            instructions: m.instructions?.trim() || undefined,
            status: m.status ?? "active",
        };
    }
    async verifyLinkedIds(patientId, refs) {
        if (refs.appointmentId) {
            const apt = await this.appointmentRepository.findAppointmentById(refs.appointmentId);
            if (!apt || extractId(apt.patientId) !== patientId) {
                throw new ValidationError("Selected appointment does not belong to this patient.");
            }
        }
        if (refs.testRecordId) {
            const test = await this.testRecordRepository.findById(refs.testRecordId);
            if (!test || extractId(test.patientId) !== patientId) {
                throw new ValidationError("Selected test record does not belong to this patient.");
            }
        }
        if (refs.consultationNoteId) {
            const note = await this.careRepository.findConsultationById(refs.consultationNoteId, { patientId });
            if (!note) {
                throw new ValidationError("Selected consultation note does not belong to this patient.");
            }
        }
    }
    async syncFollowUpScheduleItem(existingScheduleId, patientId, params) {
        const isShared = params.visibility === "shared_with_patient";
        const scheduleDate = params.recommendedDate
            ? toDateYmdUTC(params.recommendedDate)
            : null;
        // Never leave active reminders for private or cancelled recommendations
        if (!isShared || params.status === "cancelled") {
            if (existingScheduleId) {
                await this.scheduleRepository
                    .deleteItem(existingScheduleId, patientId)
                    .catch((err) => logger.warn("[CareService] Failed to delete follow-up schedule item", {
                    existingScheduleId,
                    error: err,
                }));
            }
            return null;
        }
        // If marked completed and an existing linked schedule item exists -> mark completed
        if (params.status === "completed") {
            if (existingScheduleId) {
                await this.scheduleRepository
                    .setCompleted(existingScheduleId, patientId, true)
                    .catch(() => { });
            }
            return existingScheduleId ?? null;
        }
        const shouldHaveSchedule = Boolean(scheduleDate) &&
            (params.status === "scheduled" || params.reminder.enabled);
        if (!shouldHaveSchedule) {
            if (existingScheduleId) {
                await this.scheduleRepository
                    .deleteItem(existingScheduleId, patientId)
                    .catch(() => { });
            }
            return null;
        }
        const reminderPayload = {
            enabled: params.reminder.enabled,
            reminderTime: params.reminder.enabled
                ? params.reminder.reminderTime || "09:00"
                : undefined,
        };
        if (existingScheduleId) {
            const updated = await this.scheduleRepository.updateItem(existingScheduleId, patientId, {
                title: buildFollowUpScheduleTitle(params.title),
                category: "follow_up",
                date: scheduleDate,
                notes: params.description?.trim() || undefined,
                reminder: reminderPayload,
                resetReminderDelivery: params.resetReminderDelivery,
            });
            if (updated) {
                await this.scheduleRepository
                    .setCompleted(existingScheduleId, patientId, false)
                    .catch(() => { });
                return existingScheduleId;
            }
        }
        const created = await this.scheduleRepository.createitem({
            userId: patientId,
            title: buildFollowUpScheduleTitle(params.title),
            category: "follow_up",
            date: scheduleDate,
            notes: params.description?.trim() || undefined,
            reminder: reminderPayload,
            recurrence: { frequency: "none" },
            source: "doctor",
        });
        return created._id.toString();
    }
    // ── Patient Care Overview (Aggregated Read-Only + Patient Follow-up Actions) ──
    async getPatientCareOverview(patientId) {
        const [activePrimaryRel, pendingPrimaryRel, rawAppointments, sharedConsultations, sharedPrescriptions, sharedFollowUps, completedTestsResult,] = await Promise.all([
            this.primaryDoctorRepository.findActiveRelationship(patientId),
            this.primaryDoctorRepository.findPendingRelationship(patientId),
            this.appointmentRepository.findPatientAppointments(patientId),
            this.careRepository.findConsultationsForPatientShared(patientId),
            this.careRepository.findPrescriptionsForPatientShared(patientId),
            this.careRepository.findFollowUpsForPatientShared(patientId),
            this.testRecordRepository.findPaginated({
                page: 1,
                limit: 50,
                patientId,
                bucket: "completed",
                sort: "newest",
            }),
        ]);
        const patientAppointments = rawAppointments.map((apt) => toAppointmentDTO(apt, { forPatient: true }));
        const startOfToday = new Date();
        startOfToday.setUTCHours(0, 0, 0, 0);
        const upcomingAppointments = patientAppointments
            .filter((apt) => ACTIVE_BOOKED_APPOINTMENT_STATUSES.includes(apt.status) &&
            new Date(apt.appointmentDate).getTime() >= startOfToday.getTime())
            .sort((a, b) => new Date(a.appointmentDate).getTime() -
            new Date(b.appointmentDate).getTime() ||
            a.timeSlot.localeCompare(b.timeSlot));
        // Primary doctor + next upcoming appointment with that doctor
        let primaryDoctor = null;
        if (activePrimaryRel && activePrimaryRel.doctorApplicationId) {
            const docApp = activePrimaryRel.doctorApplicationId;
            const docUser = activePrimaryRel.doctorId;
            const docUserId = docUser?._id
                ? docUser._id.toString()
                : extractId(activePrimaryRel.doctorId);
            primaryDoctor = {
                id: docApp._id ? docApp._id.toString() : "",
                userId: docUserId,
                name: docUser?.name || docApp.fullName,
                fullName: docApp.fullName,
                specialization: docApp.specialization,
                qualification: docApp.qualification || "",
                experience: docApp.experience || 0,
                clinicName: docApp.clinicName,
                clinicAddress: docApp.clinicAddress || "",
                profileImage: docApp.profileImage,
                phone: docUser?.phone,
                availability: docApp.availability,
                consultationFee: docApp.consultationFee,
                isPrimary: true,
                relationshipStatus: "active",
                upcomingAppointment: upcomingAppointments.find((apt) => apt.doctorId === docUserId) ?? null,
            };
        }
        let pendingPrimaryDoctor = null;
        if (!primaryDoctor && pendingPrimaryRel && pendingPrimaryRel.doctorApplicationId) {
            const docApp = pendingPrimaryRel.doctorApplicationId;
            const docUser = pendingPrimaryRel.doctorId;
            const docUserId = docUser?._id
                ? docUser._id.toString()
                : extractId(pendingPrimaryRel.doctorId);
            pendingPrimaryDoctor = {
                relationshipId: pendingPrimaryRel._id.toString(),
                requestedAt: pendingPrimaryRel.requestedAt.toISOString(),
                doctor: {
                    id: docApp._id ? docApp._id.toString() : "",
                    userId: docUserId,
                    name: docUser?.name || docApp.fullName,
                    fullName: docApp.fullName,
                    specialization: docApp.specialization,
                    qualification: docApp.qualification || "",
                    experience: docApp.experience || 0,
                    registrationNumber: "",
                    consultationFee: docApp.consultationFee || 0,
                    clinicName: docApp.clinicName,
                    clinicAddress: docApp.clinicAddress || "",
                    profileImage: docApp.profileImage,
                    availability: docApp.availability ?? {
                        days: [],
                        startTime: "",
                        endTime: "",
                    },
                    isVerified: true,
                    phone: docUser?.phone,
                },
            };
        }
        // Other treating doctors (scheduled/completed appointments, excluding active primary doctor)
        const treatingDoctorMap = new Map();
        for (const apt of patientAppointments) {
            if (apt.status === "cancelled" || !apt.doctor)
                continue;
            if (primaryDoctor && apt.doctor.userId === primaryDoctor.userId)
                continue;
            if (treatingDoctorMap.has(apt.doctor.userId))
                continue;
            treatingDoctorMap.set(apt.doctor.userId, {
                id: apt.doctor.id,
                userId: apt.doctor.userId,
                name: apt.doctor.name,
                fullName: apt.doctor.fullName,
                specialization: apt.doctor.specialization,
                qualification: apt.doctor.qualification,
                experience: apt.doctor.experience,
                clinicName: apt.doctor.clinicName,
                clinicAddress: apt.doctor.clinicAddress,
                profileImage: apt.doctor.profileImage,
                phone: apt.doctor.phone,
                availability: apt.doctor.availability,
                consultationFee: apt.doctor.consultationFee,
                isPrimary: false,
                relationshipStatus: "treating",
                upcomingAppointment: upcomingAppointments.find((u) => u.doctorId === apt.doctor.userId) ??
                    null,
            });
        }
        const consultationNotes = sharedConsultations.map((note) => toConsultationNoteDTO(note, {
            includePrivateNotes: false,
            includeAuditHistory: false,
        }));
        const prescriptionDTOs = sharedPrescriptions.map((rx) => toPrescriptionDTO(rx, { includeAuditHistory: false }));
        const activePrescriptions = prescriptionDTOs.filter((p) => p.status === "active");
        const historicalPrescriptions = prescriptionDTOs.filter((p) => p.status === "completed" || p.status === "cancelled");
        const followUpRecommendations = sharedFollowUps.map(toFollowUpRecommendationDTO);
        // Unified Care History Timeline built dynamically from patient-visible records
        const careHistory = [];
        for (const apt of patientAppointments) {
            if (apt.status !== "completed")
                continue;
            const dateStr = (apt.completedAt ||
                apt.appointmentDate ||
                apt.createdAt).toISOString();
            careHistory.push({
                id: `apt-${apt.id}`,
                eventType: "consultation_completed",
                title: `Completed ${apt.appointmentType === "follow_up" ? "Follow-up Visit" : apt.appointmentType === "antenatal_checkup" ? "Antenatal Checkup" : "Consultation"}`,
                date: dateStr,
                providerName: apt.doctorName || "Attending Doctor",
                providerSpecialization: apt.doctorSpecialization,
                description: apt.consultationNotes ||
                    apt.reason ||
                    `Completed visit at ${apt.doctorClinicName || "clinic"}.`,
                status: "completed",
                sourceId: apt.id,
                linkTarget: "appointments",
            });
        }
        for (const note of consultationNotes) {
            careHistory.push({
                id: `note-${note.id}`,
                eventType: "consultation_note",
                title: note.diagnosis
                    ? `Consultation Summary: ${note.diagnosis}`
                    : "Shared Consultation Summary",
                date: note.consultationDate,
                providerName: note.doctorName || "Attending Doctor",
                providerSpecialization: note.doctorSpecialization,
                description: note.summary,
                status: "shared_with_patient",
                sourceId: note.id,
                linkTarget: "care_consultations",
            });
        }
        for (const rx of prescriptionDTOs) {
            const medsLabel = rx.medications
                .map((m) => `${m.medicationName} (${m.dosage})`)
                .slice(0, 3)
                .join(", ");
            careHistory.push({
                id: `rx-${rx.id}`,
                eventType: "prescription",
                title: `Prescription (${rx.medications.length} medication${rx.medications.length === 1 ? "" : "s"})`,
                date: rx.prescriptionDate,
                providerName: rx.doctorName || "Prescribing Doctor",
                providerSpecialization: rx.doctorSpecialization,
                description: medsLabel || rx.generalInstructions || "Shared prescription.",
                status: rx.status,
                sourceId: rx.id,
                linkTarget: "care_prescriptions",
            });
        }
        for (const testDoc of completedTestsResult.items) {
            const docName = typeof testDoc.doctorId === "object" &&
                testDoc.doctorId !== null &&
                "name" in testDoc.doctorId
                ? String(testDoc.doctorId.name || "Ordered Doctor")
                : "Ordered Doctor";
            const isResults = testDoc.status === "results_available";
            careHistory.push({
                id: `test-${testDoc._id.toString()}`,
                eventType: isResults ? "test_results" : "test_completed",
                title: isResults
                    ? `Test Results Shared: ${testDoc.testName}`
                    : `Test Completed: ${testDoc.testName}`,
                date: testDoc.testDate.toISOString(),
                providerName: docName,
                description: testDoc.resultsSummary ||
                    `Performed at ${testDoc.hospitalName}.`,
                status: testDoc.status,
                sourceId: testDoc._id.toString(),
                linkTarget: "tests",
            });
        }
        for (const fu of followUpRecommendations) {
            careHistory.push({
                id: `fu-${fu.id}`,
                eventType: "follow_up",
                title: `Follow-Up: ${fu.title}`,
                date: fu.completedAt || fu.recommendedDate || fu.sharedAt || fu.createdAt,
                providerName: fu.doctorName || "Attending Doctor",
                providerSpecialization: fu.doctorSpecialization,
                description: fu.description ||
                    (fu.timeframe ? `Recommended timeframe: ${fu.timeframe}` : "Follow-up guidance."),
                status: fu.status,
                sourceId: fu.id,
                linkTarget: "care_follow_ups",
            });
        }
        careHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return {
            primaryDoctor,
            pendingPrimaryDoctor,
            otherTreatingDoctors: Array.from(treatingDoctorMap.values()),
            upcomingAppointments,
            consultationNotes,
            prescriptions: {
                active: activePrescriptions,
                historical: historicalPrescriptions,
            },
            followUpRecommendations,
            careHistory,
        };
    }
    async getSharedConsultationForPatient(patientId, consultationId) {
        const doc = await this.careRepository.findConsultationById(consultationId, {
            patientId,
            sharedOnly: true,
        });
        if (!doc) {
            throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
        }
        return toConsultationNoteDTO(doc, {
            includePrivateNotes: false,
            includeAuditHistory: false,
        });
    }
    async getSharedPrescriptionForPatient(patientId, prescriptionId) {
        const doc = await this.careRepository.findPrescriptionById(prescriptionId, {
            patientId,
            sharedPublishedOnly: true,
        });
        if (!doc) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        return toPrescriptionDTO(doc, { includeAuditHistory: false });
    }
    async completeFollowUpAsPatient(patientId, followUpId) {
        const existing = await this.careRepository.findFollowUpById(followUpId, {
            patientId,
            sharedOnly: true,
        });
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        if (existing.status === "cancelled") {
            throw new ValidationError("Cancelled follow-up recommendations cannot be completed.");
        }
        if (existing.scheduleItemId) {
            await this.scheduleRepository
                .setCompleted(existing.scheduleItemId.toString(), patientId, true)
                .catch(() => { });
        }
        const updated = await this.careRepository.updateFollowUpById(followUpId, {
            status: "completed",
            completedAt: new Date(),
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        return toFollowUpRecommendationDTO(updated);
    }
    async scheduleFollowUpAsPatient(patientId, followUpId) {
        const existing = await this.careRepository.findFollowUpById(followUpId, {
            patientId,
            sharedOnly: true,
        });
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        if (existing.status === "cancelled" || existing.status === "completed") {
            throw new ValidationError(`Follow-up recommendations with status "${existing.status}" cannot be scheduled.`);
        }
        const fallbackDate = existing.recommendedDate ??
            new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const nextReminder = {
            enabled: existing.reminder?.enabled ?? true,
            reminderTime: existing.reminder?.reminderTime || "09:00",
        };
        const nextScheduleItemId = await this.syncFollowUpScheduleItem(existing.scheduleItemId?.toString(), patientId, {
            title: existing.title,
            description: existing.description,
            recommendedDate: fallbackDate,
            status: "scheduled",
            visibility: existing.visibility,
            reminder: nextReminder,
            resetReminderDelivery: true,
        });
        const updated = await this.careRepository.updateFollowUpById(followUpId, {
            status: "scheduled",
            recommendedDate: fallbackDate,
            reminder: nextReminder,
            scheduleItemId: nextScheduleItemId,
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        return toFollowUpRecommendationDTO(updated);
    }
    // ── Prescription Document Access (Patient + Authorized Doctor) ──
    async findAuthorizedPrescriptionForFile(requester, prescriptionId) {
        if (requester.role === "user") {
            const rx = await this.careRepository.findPrescriptionById(prescriptionId, {
                patientId: requester.userId,
                sharedPublishedOnly: true,
            });
            if (!rx) {
                throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
            }
            return rx;
        }
        if (requester.role === "doctor") {
            const rx = await this.careRepository.findPrescriptionById(prescriptionId);
            if (!rx) {
                throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
            }
            if (extractId(rx.doctorId) !== requester.userId) {
                await this.verifyDoctorPatientAccess(requester.userId, extractId(rx.patientId));
            }
            return rx;
        }
        throw new ForbiddenError(HttpResponse.CARE_ACCESS_DENIED);
    }
    async getPrescriptionDocumentFile(requester, prescriptionId) {
        const rx = await this.findAuthorizedPrescriptionForFile(requester, prescriptionId);
        // If an uploaded file exists, stream the private document from configured storage;
        // otherwise generate a digital clinical prescription PDF on demand.
        if (!rx.document?.fileKey) {
            const dto = toPrescriptionDTO(rx, { includeAuditHistory: false });
            const pdfBuffer = buildPrescriptionPdfBuffer(dto);
            return {
                stream: Readable.from(pdfBuffer),
                mimeType: "application/pdf",
                fileName: `prescription-${rx._id.toString().slice(-6)}.pdf`,
                fileSize: pdfBuffer.length,
            };
        }
        try {
            const stored = await this.storageService.getPrivateObjectStream(rx.document.fileKey, rx.document.storageProvider);
            return {
                stream: stored.stream,
                mimeType: rx.document.mimeType,
                fileName: rx.document.originalFileName || rx.document.fileName,
                fileSize: stored.contentLength ?? rx.document.fileSize,
            };
        }
        catch (error) {
            logger.error("[CareService] Failed to fetch prescription document", {
                prescriptionId,
                error,
            });
            throw new NotFoundError(HttpResponse.MEDICAL_RECORD_FILE_MISSING);
        }
    }
    async getPrescriptionDocumentSignedUrl(requester, prescriptionId, disposition) {
        const rx = await this.findAuthorizedPrescriptionForFile(requester, prescriptionId);
        if (!rx.document?.fileKey) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_DOC_NOT_FOUND);
        }
        const fileName = rx.document.originalFileName || rx.document.fileName;
        const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "prescription";
        const expiresIn = 120;
        const url = await this.storageService.getSignedUrl(rx.document.fileKey, {
            expiresIn,
            contentDisposition: `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(safeAscii)}`,
            contentType: rx.document.mimeType,
        }, rx.document.storageProvider);
        if (!url || rx.document.storageProvider === "local") {
            throw new AppError("Signed URLs are only available when cloud storage is enabled.", HttpStatus.BAD_REQUEST);
        }
        return { url, expiresIn };
    }
    // ── Doctor Consultation Notes ───────────────────────────
    async getDoctorConsultations(doctorId, filters) {
        if (filters?.patientId) {
            await this.verifyDoctorPatientAccess(doctorId, filters.patientId);
        }
        const items = await this.careRepository.findConsultationsForDoctor(doctorId, filters);
        return items.map((doc) => toConsultationNoteDTO(doc, { includePrivateNotes: true }));
    }
    async createConsultationNote(doctorId, dto) {
        await this.ensurePatientExists(dto.patientId);
        await this.verifyDoctorPatientAccess(doctorId, dto.patientId);
        await this.verifyLinkedIds(dto.patientId, {
            appointmentId: dto.appointmentId,
        });
        const visibility = dto.visibility ?? "private";
        const isShared = visibility === "shared_with_patient";
        const status = dto.status ?? (isShared ? "finalized" : "draft");
        const { doctorApplicationId, doctorName } = await this.getDoctorActorInfo(doctorId);
        const now = new Date();
        const initialAction = isShared
            ? "shared"
            : status === "finalized"
                ? "finalized"
                : "created";
        const auditHistory = [
            {
                action: initialAction,
                actorId: new Types.ObjectId(doctorId),
                actorName: doctorName,
                timestamp: now,
                summarySnapshot: dto.summary.trim(),
            },
        ];
        const created = await this.careRepository.createConsultationNote({
            patientId: dto.patientId,
            doctorId,
            doctorApplicationId,
            appointmentId: dto.appointmentId,
            consultationDate: parseDateOnlyUTC(dto.consultationDate),
            consultationType: (dto.consultationType ?? "routine_antenatal"),
            pregnancyWeek: dto.pregnancyWeek,
            trimester: dto.trimester,
            chiefComplaints: dto.chiefComplaints?.trim() || undefined,
            summary: dto.summary.trim(),
            symptomsOrConcerns: dto.symptomsOrConcerns?.trim() || undefined,
            relevantMedicalHistory: dto.relevantMedicalHistory?.trim() || undefined,
            clinicalObservations: dto.clinicalObservations?.trim() || undefined,
            examinationFindings: dto.examinationFindings?.trim() || undefined,
            assessment: dto.assessment?.trim() || undefined,
            diagnosis: dto.diagnosis?.trim() || undefined,
            treatmentPlan: dto.treatmentPlan?.trim() || undefined,
            recommendations: dto.recommendations?.trim() || undefined,
            patientInstructions: dto.patientInstructions?.trim() || undefined,
            additionalInstructions: dto.additionalInstructions?.trim() || undefined,
            followUpRecommended: Boolean(dto.followUpRecommended),
            followUpTimeframe: dto.followUpTimeframe?.trim() || undefined,
            additionalTestsRequired: Boolean(dto.additionalTestsRequired),
            privateNotes: dto.privateNotes?.trim() || undefined,
            status,
            finalizedAt: status === "finalized" ? now : null,
            visibility,
            sharedAt: isShared ? now : null,
            sharedBy: isShared ? doctorId : null,
            auditHistory,
        });
        if (isShared) {
            await this.sendCareNotification({
                userId: dto.patientId,
                type: "CONSULTATION_SHARED",
                title: `Consultation Summary Shared by ${doctorName}`,
                message: `${doctorName} shared your consultation notes and recommendations dated ${dto.consultationDate}.`,
                pushTitle: "Consultation Summary Available",
                pushBody: `${doctorName} shared a consultation summary in your Care Overview.`,
                metadata: {
                    consultationNoteId: created._id.toString(),
                    appointmentId: dto.appointmentId,
                    patientId: dto.patientId,
                    doctorId,
                },
            });
        }
        return toConsultationNoteDTO(created, { includePrivateNotes: true });
    }
    async updateConsultationNote(doctorId, consultationId, dto) {
        const existing = await this.careRepository.findConsultationById(consultationId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, patientId);
        }
        if (dto.appointmentId) {
            await this.verifyLinkedIds(patientId, {
                appointmentId: dto.appointmentId,
            });
        }
        const clinicalFieldKeys = [
            "consultationDate",
            "consultationType",
            "pregnancyWeek",
            "trimester",
            "chiefComplaints",
            "summary",
            "symptomsOrConcerns",
            "relevantMedicalHistory",
            "clinicalObservations",
            "examinationFindings",
            "assessment",
            "diagnosis",
            "treatmentPlan",
            "recommendations",
            "patientInstructions",
            "additionalInstructions",
            "followUpRecommended",
            "followUpTimeframe",
            "additionalTestsRequired",
            "privateNotes",
        ];
        const changedFields = clinicalFieldKeys.filter((k) => dto[k] !== undefined);
        const isFinalizedRecord = existing.status === "finalized";
        if (isFinalizedRecord && changedFields.length > 0 && !dto.amendmentReason?.trim()) {
            throw new ValidationError("Please provide an amendment reason when updating a finalized consultation record.");
        }
        const nextVisibility = dto.visibility ?? existing.visibility;
        const nextStatus = dto.status ??
            (nextVisibility === "shared_with_patient"
                ? "finalized"
                : (existing.status ?? "draft"));
        let sharedAtUpdate;
        let sharedByUpdate;
        const becameShared = nextVisibility === "shared_with_patient" &&
            existing.visibility !== "shared_with_patient";
        if (dto.visibility !== undefined) {
            if (dto.visibility === "shared_with_patient") {
                sharedAtUpdate = existing.sharedAt ?? new Date();
                sharedByUpdate = doctorId;
            }
            else {
                sharedAtUpdate = null;
                sharedByUpdate = null;
            }
        }
        const normalizeNullable = (val) => val === null ? null : val !== undefined ? val.trim() || null : undefined;
        const { doctorName } = await this.getDoctorActorInfo(doctorId);
        const auditAction = isFinalizedRecord
            ? "amended"
            : becameShared
                ? "shared"
                : nextStatus === "finalized" && existing.status !== "finalized"
                    ? "finalized"
                    : "updated";
        const updated = await this.careRepository.updateConsultationById(consultationId, {
            appointmentId: dto.appointmentId,
            consultationDate: dto.consultationDate
                ? parseDateOnlyUTC(dto.consultationDate)
                : undefined,
            consultationType: dto.consultationType,
            pregnancyWeek: dto.pregnancyWeek,
            trimester: dto.trimester,
            chiefComplaints: normalizeNullable(dto.chiefComplaints),
            summary: dto.summary?.trim(),
            symptomsOrConcerns: normalizeNullable(dto.symptomsOrConcerns),
            relevantMedicalHistory: normalizeNullable(dto.relevantMedicalHistory),
            clinicalObservations: normalizeNullable(dto.clinicalObservations),
            examinationFindings: normalizeNullable(dto.examinationFindings),
            assessment: normalizeNullable(dto.assessment),
            diagnosis: normalizeNullable(dto.diagnosis),
            treatmentPlan: normalizeNullable(dto.treatmentPlan),
            recommendations: normalizeNullable(dto.recommendations),
            patientInstructions: normalizeNullable(dto.patientInstructions),
            additionalInstructions: normalizeNullable(dto.additionalInstructions),
            followUpRecommended: dto.followUpRecommended,
            followUpTimeframe: normalizeNullable(dto.followUpTimeframe),
            additionalTestsRequired: dto.additionalTestsRequired,
            privateNotes: normalizeNullable(dto.privateNotes),
            status: nextStatus,
            finalizedAt: nextStatus === "finalized"
                ? (existing.finalizedAt ?? new Date())
                : existing.finalizedAt,
            visibility: nextVisibility,
            sharedAt: sharedAtUpdate,
            sharedBy: sharedByUpdate,
            auditEntry: {
                action: auditAction,
                actorId: new Types.ObjectId(doctorId),
                actorName: doctorName,
                timestamp: new Date(),
                reason: dto.amendmentReason?.trim() || undefined,
                changedFields: [...changedFields],
                summarySnapshot: auditAction === "amended" ? existing.summary : undefined,
            },
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
        }
        if (becameShared) {
            await this.sendCareNotification({
                userId: patientId,
                type: "CONSULTATION_SHARED",
                title: `Consultation Summary Shared by ${doctorName}`,
                message: `${doctorName} shared your consultation notes and recommendations.`,
                pushTitle: "Consultation Summary Available",
                pushBody: `${doctorName} shared a consultation summary in your Care Overview.`,
                metadata: {
                    consultationNoteId: updated._id.toString(),
                    patientId,
                    doctorId,
                },
            });
        }
        return toConsultationNoteDTO(updated, { includePrivateNotes: true });
    }
    async shareConsultationNote(doctorId, consultationId) {
        const existing = await this.careRepository.findConsultationById(consultationId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, patientId);
        }
        const { doctorName } = await this.getDoctorActorInfo(doctorId);
        const now = new Date();
        const updated = await this.careRepository.updateConsultationById(consultationId, {
            status: "finalized",
            finalizedAt: existing.finalizedAt ?? now,
            visibility: "shared_with_patient",
            sharedAt: existing.sharedAt ?? now,
            sharedBy: doctorId,
            auditEntry: {
                action: "shared",
                actorId: new Types.ObjectId(doctorId),
                actorName: doctorName,
                timestamp: now,
            },
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
        }
        await this.sendCareNotification({
            userId: patientId,
            type: "CONSULTATION_SHARED",
            title: `Consultation Summary Shared by ${doctorName}`,
            message: `${doctorName} shared consultation notes from ${updated.consultationDate.toISOString().slice(0, 10)}.`,
            pushTitle: "Consultation Summary Available",
            pushBody: `${doctorName} shared a consultation summary in your Care Overview.`,
            metadata: {
                consultationNoteId: updated._id.toString(),
                patientId,
                doctorId,
            },
        });
        return toConsultationNoteDTO(updated, { includePrivateNotes: true });
    }
    async deleteConsultationNote(doctorId, consultationId) {
        const existing = await this.careRepository.findConsultationById(consultationId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_CONSULTATION_NOT_FOUND);
        }
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, extractId(existing.patientId));
        }
        await this.careRepository.softDeleteConsultationById(consultationId);
    }
    // ── Doctor Prescriptions ────────────────────────────────
    async getDoctorPrescriptions(doctorId, filters) {
        if (filters?.patientId) {
            await this.verifyDoctorPatientAccess(doctorId, filters.patientId);
        }
        const items = await this.careRepository.findPrescriptionsForDoctor(doctorId, filters);
        return items.map((rx) => toPrescriptionDTO(rx));
    }
    async createPrescription(doctorId, dto) {
        await this.ensurePatientExists(dto.patientId);
        await this.verifyDoctorPatientAccess(doctorId, dto.patientId);
        await this.verifyLinkedIds(dto.patientId, {
            appointmentId: dto.appointmentId,
            consultationNoteId: dto.consultationNoteId,
        });
        const status = dto.status ?? "draft";
        const visibility = status === "draft" ? "private" : (dto.visibility ?? "private");
        const isShared = visibility === "shared_with_patient";
        if (dto.doctorVerified === false && (status !== "draft" || isShared)) {
            throw new ValidationError("Please verify all medication details before publishing this prescription.");
        }
        const doctorVerified = dto.doctorVerified !== undefined ? dto.doctorVerified : status !== "draft";
        const { doctorApplicationId, doctorName } = await this.getDoctorActorInfo(doctorId);
        const now = new Date();
        const auditHistory = [
            {
                action: isShared ? "shared" : doctorVerified ? "verified" : "created",
                actorId: new Types.ObjectId(doctorId),
                actorName: doctorName,
                timestamp: now,
            },
        ];
        const created = await this.careRepository.createPrescription({
            patientId: dto.patientId,
            doctorId,
            doctorApplicationId,
            appointmentId: dto.appointmentId,
            consultationNoteId: dto.consultationNoteId,
            prescriptionDate: parseDateOnlyUTC(dto.prescriptionDate),
            medications: dto.medications.map((m) => this.mapMedicationInput(m)),
            generalInstructions: dto.generalInstructions?.trim() || undefined,
            status,
            doctorVerified,
            verifiedAt: doctorVerified ? now : null,
            visibility,
            sharedAt: isShared ? now : null,
            sharedBy: isShared ? doctorId : null,
            auditHistory,
        });
        if (isShared) {
            await this.sendCareNotification({
                userId: dto.patientId,
                type: "PRESCRIPTION_SHARED",
                title: `New Prescription from ${doctorName}`,
                message: `${doctorName} published a prescription dated ${dto.prescriptionDate}. Open Care Overview to review and download your prescription PDF.`,
                pushTitle: "New Prescription Available",
                pushBody: `${doctorName} shared a prescription in your Care Overview.`,
                metadata: {
                    prescriptionId: created._id.toString(),
                    consultationNoteId: dto.consultationNoteId,
                    patientId: dto.patientId,
                    doctorId,
                },
            });
        }
        return toPrescriptionDTO(created);
    }
    async updatePrescription(doctorId, prescriptionId, dto) {
        const existing = await this.careRepository.findPrescriptionById(prescriptionId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, patientId);
        }
        await this.verifyLinkedIds(patientId, {
            appointmentId: dto.appointmentId,
            consultationNoteId: dto.consultationNoteId,
        });
        const nextStatus = dto.status ?? existing.status;
        let nextVisibility = dto.visibility ?? existing.visibility;
        if (nextStatus === "draft" && nextVisibility === "shared_with_patient") {
            if (dto.visibility === "shared_with_patient" && !dto.status) {
                throw new ValidationError("Draft prescriptions cannot be shared. Publish to Active first.");
            }
            nextVisibility = "private";
        }
        const nextVerified = dto.doctorVerified !== undefined
            ? dto.doctorVerified
            : existing.doctorVerified;
        if (dto.doctorVerified === false &&
            (nextStatus !== "draft" || nextVisibility === "shared_with_patient")) {
            throw new ValidationError("Please verify all medication details before publishing this prescription.");
        }
        const clinicalChanged = dto.medications !== undefined ||
            dto.generalInstructions !== undefined ||
            dto.prescriptionDate !== undefined;
        if (existing.status !== "draft" &&
            clinicalChanged &&
            !dto.amendmentReason?.trim()) {
            throw new ValidationError("Please provide an amendment reason when editing an active or published prescription.");
        }
        let sharedAtUpdate;
        let sharedByUpdate;
        const becameShared = nextVisibility === "shared_with_patient" &&
            existing.visibility !== "shared_with_patient";
        if (becameShared) {
            sharedAtUpdate = new Date();
            sharedByUpdate = doctorId;
        }
        else if (nextVisibility === "private" &&
            existing.visibility === "shared_with_patient") {
            sharedAtUpdate = null;
            sharedByUpdate = null;
        }
        const { doctorName } = await this.getDoctorActorInfo(doctorId);
        const changedFields = Object.keys(dto).filter((k) => k !== "amendmentReason");
        const updated = await this.careRepository.updatePrescriptionById(prescriptionId, {
            appointmentId: dto.appointmentId,
            consultationNoteId: dto.consultationNoteId,
            prescriptionDate: dto.prescriptionDate
                ? parseDateOnlyUTC(dto.prescriptionDate)
                : undefined,
            medications: dto.medications?.map((m) => this.mapMedicationInput(m)),
            generalInstructions: dto.generalInstructions === null
                ? null
                : dto.generalInstructions !== undefined
                    ? dto.generalInstructions.trim() || null
                    : undefined,
            status: nextStatus,
            doctorVerified: nextVerified,
            verifiedAt: nextVerified
                ? (existing.verifiedAt ?? new Date())
                : existing.verifiedAt,
            visibility: nextVisibility,
            sharedAt: sharedAtUpdate,
            sharedBy: sharedByUpdate,
            auditEntry: {
                action: existing.status !== "draft" && clinicalChanged
                    ? "amended"
                    : becameShared
                        ? "shared"
                        : "updated",
                actorId: new Types.ObjectId(doctorId),
                actorName: doctorName,
                timestamp: new Date(),
                reason: dto.amendmentReason?.trim() || undefined,
                changedFields,
            },
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        if (becameShared) {
            await this.sendCareNotification({
                userId: patientId,
                type: "PRESCRIPTION_SHARED",
                title: `Prescription Shared by ${doctorName}`,
                message: `${doctorName} shared your prescription in Care Overview.`,
                pushTitle: "Prescription Available",
                pushBody: `${doctorName} shared a prescription in your Care Overview.`,
                metadata: {
                    prescriptionId: updated._id.toString(),
                    patientId,
                    doctorId,
                },
            });
        }
        return toPrescriptionDTO(updated);
    }
    async sharePrescription(doctorId, prescriptionId) {
        const existing = await this.careRepository.findPrescriptionById(prescriptionId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, patientId);
        }
        const { doctorName } = await this.getDoctorActorInfo(doctorId);
        const now = new Date();
        const nextStatus = existing.status === "draft" ? "active" : existing.status;
        const updated = await this.careRepository.updatePrescriptionById(prescriptionId, {
            status: nextStatus,
            doctorVerified: true,
            verifiedAt: existing.verifiedAt ?? now,
            visibility: "shared_with_patient",
            sharedAt: existing.sharedAt ?? now,
            sharedBy: doctorId,
            auditEntry: {
                action: "shared",
                actorId: new Types.ObjectId(doctorId),
                actorName: doctorName,
                timestamp: now,
            },
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        await this.sendCareNotification({
            userId: patientId,
            type: "PRESCRIPTION_SHARED",
            title: `Prescription Published by ${doctorName}`,
            message: `${doctorName} published your prescription dated ${updated.prescriptionDate.toISOString().slice(0, 10)}.`,
            pushTitle: "New Prescription Available",
            pushBody: `${doctorName} shared a prescription in your Care Overview.`,
            metadata: {
                prescriptionId: updated._id.toString(),
                patientId,
                doctorId,
            },
        });
        return toPrescriptionDTO(updated);
    }
    async discontinuePrescription(doctorId, prescriptionId, dto) {
        const existing = await this.careRepository.findPrescriptionById(prescriptionId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, patientId);
        }
        const { doctorName } = await this.getDoctorActorInfo(doctorId);
        const now = new Date();
        const cleanReason = dto.reason.trim();
        if (dto.medicationIndex !== undefined) {
            const meds = existing.medications.map((m) => ({ ...m }));
            const targetMed = meds[dto.medicationIndex];
            if (!targetMed) {
                throw new ValidationError("Selected medication entry was not found.");
            }
            if (targetMed.status === "discontinued") {
                throw new ValidationError(`${targetMed.medicationName} is already discontinued.`);
            }
            meds[dto.medicationIndex] = {
                ...targetMed,
                status: "discontinued",
                discontinuedAt: now,
                discontinuedBy: new Types.ObjectId(doctorId),
                discontinueReason: cleanReason,
            };
            const allDiscontinued = meds.every((m) => m.status === "discontinued");
            const updated = await this.careRepository.updatePrescriptionById(prescriptionId, {
                medications: meds,
                status: allDiscontinued ? "cancelled" : existing.status,
                discontinuedAt: allDiscontinued ? now : existing.discontinuedAt,
                discontinueReason: allDiscontinued
                    ? cleanReason
                    : existing.discontinueReason,
                auditEntry: {
                    action: "medication_discontinued",
                    actorId: new Types.ObjectId(doctorId),
                    actorName: doctorName,
                    timestamp: now,
                    reason: `${targetMed.medicationName}: ${cleanReason}`,
                    changedFields: [`medications[${dto.medicationIndex}]`],
                },
            });
            if (!updated) {
                throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
            }
            return toPrescriptionDTO(updated);
        }
        const updatedMeds = existing.medications.map((m) => m.status === "discontinued"
            ? m
            : {
                ...m,
                status: "discontinued",
                discontinuedAt: now,
                discontinuedBy: new Types.ObjectId(doctorId),
                discontinueReason: cleanReason,
            });
        const updated = await this.careRepository.updatePrescriptionById(prescriptionId, {
            medications: updatedMeds,
            status: "cancelled",
            discontinuedAt: now,
            discontinueReason: cleanReason,
            auditEntry: {
                action: "discontinued",
                actorId: new Types.ObjectId(doctorId),
                actorName: doctorName,
                timestamp: now,
                reason: cleanReason,
                changedFields: ["status"],
            },
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        return toPrescriptionDTO(updated);
    }
    async uploadPrescriptionDocument(doctorId, prescriptionId, file) {
        const existing = await this.careRepository.findPrescriptionById(prescriptionId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, patientId);
        }
        const validation = validateMedicalRecordFile(file);
        if (!file ||
            !validation.valid ||
            !validation.normalizedMimeType ||
            !validation.sanitizedFileName) {
            throw new ValidationError(validation.error || "Please select a valid PDF, JPG, or PNG file.");
        }
        const safePatientId = patientId.replace(/[^a-zA-Z0-9_-]/g, "");
        const fileKey = generateS3Key(`prescriptions/${safePatientId}`, validation.normalizedMimeType);
        const storageProvider = await this.storageService.uploadPrivateObject(file.buffer, fileKey, validation.normalizedMimeType);
        const previousDoc = existing.document;
        try {
            const updated = await this.careRepository.setPrescriptionDocument(prescriptionId, {
                fileName: path.basename(fileKey),
                originalFileName: validation.sanitizedFileName,
                fileKey,
                mimeType: validation.normalizedMimeType,
                fileSize: file.size,
                storageProvider,
                uploadedAt: new Date(),
            });
            if (!updated) {
                throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
            }
            if (previousDoc?.fileKey && previousDoc.fileKey !== fileKey) {
                await this.storageService
                    .deleteObjectStrict(previousDoc.fileKey, previousDoc.storageProvider)
                    .catch(() => { });
            }
            return toPrescriptionDTO(updated);
        }
        catch (error) {
            await this.storageService
                .deleteObjectStrict(fileKey, storageProvider)
                .catch(() => { });
            throw error;
        }
    }
    async deletePrescription(doctorId, prescriptionId) {
        const existing = await this.careRepository.findPrescriptionById(prescriptionId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_PRESCRIPTION_NOT_FOUND);
        }
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, extractId(existing.patientId));
        }
        if (existing.document?.fileKey) {
            await this.storageService.deleteObjectStrict(existing.document.fileKey, existing.document.storageProvider);
        }
        await this.careRepository.softDeletePrescriptionById(prescriptionId);
    }
    // ── Doctor Follow-Up Recommendations ──────────────────────
    async getDoctorFollowUps(doctorId, filters) {
        if (filters?.patientId) {
            await this.verifyDoctorPatientAccess(doctorId, filters.patientId);
        }
        const items = await this.careRepository.findFollowUpsForDoctor(doctorId, filters);
        return items.map(toFollowUpRecommendationDTO);
    }
    async createFollowUp(doctorId, dto) {
        await this.ensurePatientExists(dto.patientId);
        await this.verifyDoctorPatientAccess(doctorId, dto.patientId);
        await this.verifyLinkedIds(dto.patientId, {
            appointmentId: dto.appointmentId,
            testRecordId: dto.testRecordId,
            consultationNoteId: dto.consultationNoteId,
        });
        const status = dto.status ?? "pending";
        const visibility = dto.visibility ?? "private";
        const isShared = visibility === "shared_with_patient";
        const recommendedDate = dto.recommendedDate
            ? parseDateOnlyUTC(dto.recommendedDate)
            : null;
        const reminder = status === "cancelled"
            ? { enabled: false, reminderTime: undefined }
            : {
                enabled: dto.reminder?.enabled ?? false,
                reminderTime: dto.reminder?.enabled
                    ? dto.reminder.reminderTime || "09:00"
                    : undefined,
            };
        const { doctorApplicationId } = await this.getDoctorActorInfo(doctorId);
        const scheduleItemId = await this.syncFollowUpScheduleItem(null, dto.patientId, {
            title: dto.title,
            description: dto.description,
            recommendedDate,
            status,
            visibility,
            reminder,
            resetReminderDelivery: true,
        });
        const created = await this.careRepository.createFollowUp({
            patientId: dto.patientId,
            doctorId,
            doctorApplicationId,
            appointmentId: dto.appointmentId,
            testRecordId: dto.testRecordId,
            consultationNoteId: dto.consultationNoteId,
            scheduleItemId,
            title: dto.title.trim(),
            description: dto.description?.trim() || undefined,
            recommendedDate,
            timeframe: dto.timeframe?.trim() || undefined,
            status,
            visibility,
            sharedAt: isShared ? new Date() : null,
            sharedBy: isShared ? doctorId : null,
            reminder,
        });
        const mappedFollowUp = toFollowUpRecommendationDTO(created);
        if (isShared) {
            const { doctorName } = await this.getDoctorActorInfo(doctorId);
            const dateSuffix = mappedFollowUp.recommendedDate
                ? ` (Recommended date: ${mappedFollowUp.recommendedDate})`
                : "";
            await this.sendCareNotification({
                userId: dto.patientId,
                type: "FOLLOW_UP_RECOMMENDED",
                title: "New Follow-Up Recommendation",
                message: `${doctorName} shared a follow-up recommendation: ${mappedFollowUp.title}${dateSuffix}.`,
                pushTitle: "New Follow-Up Recommendation",
                pushBody: `${doctorName} recommended a follow-up: ${mappedFollowUp.title}.`,
                metadata: {
                    appointmentId: dto.appointmentId,
                    consultationNoteId: dto.consultationNoteId,
                    patientId: dto.patientId,
                    doctorId,
                },
            });
        }
        return mappedFollowUp;
    }
    async applyFollowUpUpdate(existing, doctorId, dto) {
        const patientId = extractId(existing.patientId);
        await this.verifyLinkedIds(patientId, {
            appointmentId: dto.appointmentId,
            testRecordId: dto.testRecordId,
            consultationNoteId: dto.consultationNoteId,
        });
        const nextStatus = dto.status ?? existing.status;
        const nextVisibility = dto.visibility ?? existing.visibility;
        const nextTitle = dto.title?.trim() ?? existing.title;
        const nextDescription = dto.description === null
            ? undefined
            : dto.description !== undefined
                ? dto.description.trim() || undefined
                : existing.description;
        const nextDate = dto.recommendedDate === null
            ? null
            : dto.recommendedDate !== undefined
                ? parseDateOnlyUTC(dto.recommendedDate)
                : (existing.recommendedDate ?? null);
        const nextReminder = nextStatus === "cancelled"
            ? { enabled: false, reminderTime: undefined }
            : dto.reminder !== undefined
                ? {
                    enabled: dto.reminder.enabled,
                    reminderTime: dto.reminder.enabled
                        ? dto.reminder.reminderTime ||
                            existing.reminder?.reminderTime ||
                            "09:00"
                        : undefined,
                }
                : {
                    enabled: Boolean(existing.reminder?.enabled),
                    reminderTime: existing.reminder?.reminderTime,
                };
        const existingDateStr = existing.recommendedDate
            ? toDateYmdUTC(existing.recommendedDate)
            : null;
        const nextDateStr = nextDate ? toDateYmdUTC(nextDate) : null;
        const reminderScheduleChanged = nextDateStr !== existingDateStr ||
            nextReminder.enabled !== Boolean(existing.reminder?.enabled) ||
            nextReminder.reminderTime !== existing.reminder?.reminderTime;
        const nextScheduleItemId = await this.syncFollowUpScheduleItem(existing.scheduleItemId?.toString(), patientId, {
            title: nextTitle,
            description: nextDescription,
            recommendedDate: nextDate,
            status: nextStatus,
            visibility: nextVisibility,
            reminder: nextReminder,
            resetReminderDelivery: reminderScheduleChanged,
        });
        let sharedAtUpdate;
        let sharedByUpdate;
        if (nextVisibility === "shared_with_patient" && existing.visibility !== "shared_with_patient") {
            sharedAtUpdate = new Date();
            sharedByUpdate = doctorId;
        }
        else if (nextVisibility === "private" && existing.visibility === "shared_with_patient") {
            sharedAtUpdate = null;
            sharedByUpdate = null;
        }
        const completedAt = nextStatus === "completed"
            ? (existing.completedAt ?? new Date())
            : nextStatus === "pending" || nextStatus === "scheduled"
                ? null
                : undefined;
        const cancelledAt = nextStatus === "cancelled"
            ? (existing.cancelledAt ?? new Date())
            : nextStatus === "pending" || nextStatus === "scheduled"
                ? null
                : undefined;
        const updated = await this.careRepository.updateFollowUpById(existing._id.toString(), {
            appointmentId: dto.appointmentId,
            testRecordId: dto.testRecordId,
            consultationNoteId: dto.consultationNoteId,
            scheduleItemId: nextScheduleItemId,
            title: nextTitle,
            description: dto.description === null
                ? null
                : dto.description !== undefined
                    ? dto.description.trim() || null
                    : undefined,
            recommendedDate: nextDate,
            timeframe: dto.timeframe === null
                ? null
                : dto.timeframe !== undefined
                    ? dto.timeframe.trim() || null
                    : undefined,
            status: nextStatus,
            visibility: nextVisibility,
            sharedAt: sharedAtUpdate,
            sharedBy: sharedByUpdate,
            reminder: nextReminder,
            completedAt,
            cancelledAt,
        });
        if (!updated) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        const mappedFollowUp = toFollowUpRecommendationDTO(updated);
        if (nextVisibility === "shared_with_patient") {
            const newlyShared = existing.visibility !== "shared_with_patient";
            const { doctorName } = await this.getDoctorActorInfo(doctorId);
            const dateSuffix = mappedFollowUp.recommendedDate
                ? ` (Recommended date: ${mappedFollowUp.recommendedDate})`
                : "";
            await this.sendCareNotification({
                userId: existing.patientId.toString(),
                type: "FOLLOW_UP_RECOMMENDED",
                title: newlyShared
                    ? "Follow-Up Recommendation Shared"
                    : "Follow-Up Recommendation Updated",
                message: `${doctorName} ${newlyShared ? "shared" : "updated"} your follow-up: ${mappedFollowUp.title}${dateSuffix}.`,
                pushTitle: newlyShared
                    ? "Follow-Up Recommendation Shared"
                    : "Follow-Up Recommendation Updated",
                pushBody: `${doctorName}: ${mappedFollowUp.title}${dateSuffix}.`,
                metadata: {
                    appointmentId: dto.appointmentId ?? existing.appointmentId?.toString(),
                    consultationNoteId: dto.consultationNoteId ?? existing.consultationNoteId?.toString(),
                    patientId: existing.patientId.toString(),
                    doctorId,
                },
            });
        }
        return mappedFollowUp;
    }
    async updateFollowUp(doctorId, followUpId, dto) {
        const existing = await this.careRepository.findFollowUpById(followUpId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, extractId(existing.patientId));
        }
        return await this.applyFollowUpUpdate(existing, doctorId, dto);
    }
    async shareFollowUp(doctorId, followUpId) {
        const existing = await this.careRepository.findFollowUpById(followUpId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, extractId(existing.patientId));
        }
        return await this.applyFollowUpUpdate(existing, doctorId, {
            visibility: "shared_with_patient",
        });
    }
    async deleteFollowUp(doctorId, followUpId) {
        const existing = await this.careRepository.findFollowUpById(followUpId);
        if (!existing) {
            throw new NotFoundError(HttpResponse.CARE_FOLLOWUP_NOT_FOUND);
        }
        const patientId = extractId(existing.patientId);
        if (extractId(existing.doctorId) !== doctorId) {
            await this.verifyDoctorPatientAccess(doctorId, patientId);
        }
        if (existing.scheduleItemId) {
            await this.scheduleRepository
                .deleteItem(existing.scheduleItemId.toString(), patientId)
                .catch(() => { });
        }
        await this.careRepository.softDeleteFollowUpById(followUpId);
    }
    // ── Unified Pregnancy Care Timeline (Patient & Doctor Views) ──
    async getPatientPregnancyCareTimeline(patientId, query) {
        const [patientUser, relationships, appointments, consultations, testRequestsResult, testRecordsResult, medicalRecordsResult, prescriptions, followUps,] = await Promise.all([
            this.userRepository.findById(patientId),
            this.primaryDoctorRepository.findPatientRelationshipHistory
                ? this.primaryDoctorRepository.findPatientRelationshipHistory(patientId)
                : this.primaryDoctorRepository
                    .findActiveRelationship(patientId)
                    .then((rel) => (rel ? [rel] : [])),
            this.appointmentRepository.findPatientAppointments(patientId),
            this.careRepository.findConsultationsForPatientShared(patientId),
            this.testRequestRepository
                ? this.testRequestRepository.findPaginated({
                    page: 1,
                    limit: 200,
                    patientId,
                    sort: "newest",
                })
                : Promise.resolve({ items: [] }),
            this.testRecordRepository.findPaginated({
                page: 1,
                limit: 200,
                patientId,
                bucket: "all",
                sort: "newest",
            }),
            this.medicalRecordRepository
                ? this.medicalRecordRepository.findPaginatedByPatient(patientId, {
                    page: 1,
                    limit: 200,
                    sort: "newest",
                })
                : Promise.resolve({ items: [] }),
            this.careRepository.findPrescriptionsForPatientShared(patientId),
            this.careRepository.findFollowUpsForPatientShared(patientId),
        ]);
        return buildUnifiedCareTimeline({
            viewer: "patient",
            patientId,
            lmpDate: patientUser?.lmpDate ?? null,
            sharePregnancyDetails: true,
            shareMedicalRecordsConsent: true,
            relationships,
            appointments,
            consultations,
            testRequests: testRequestsResult.items,
            testRecords: testRecordsResult.items,
            medicalRecords: medicalRecordsResult.items,
            prescriptions,
            followUps,
        }, query);
    }
    async getDoctorPatientCareTimeline(doctorId, patientId, query) {
        const activeRel = this.primaryDoctorRepository
            .findActiveRelationshipForDoctorAndPatient
            ? await this.primaryDoctorRepository.findActiveRelationshipForDoctorAndPatient(doctorId, patientId)
            : await this.primaryDoctorRepository.findActiveRelationship(patientId);
        if (!activeRel || extractId(activeRel.doctorId) !== doctorId) {
            throw new ForbiddenError(HttpResponse.CARE_ACCESS_DENIED);
        }
        const sharePregnancyDetails = activeRel.sharePregnancyDetails !== false;
        const shareMedicalRecordsConsent = activeRel.shareMedicalRecordsConsent === true;
        const relPatientObj = typeof activeRel.patientId === "object" &&
            activeRel.patientId !== null &&
            "lmpDate" in activeRel.patientId
            ? activeRel.patientId
            : null;
        const [patientUser, allDoctorAppointments, consultations, testRequestsResult, testRecordsResult, medicalRecordsResult, prescriptions, followUps,] = await Promise.all([
            relPatientObj?.lmpDate
                ? Promise.resolve(null)
                : this.userRepository.findById(patientId),
            this.appointmentRepository.findDoctorAppointments(doctorId),
            this.careRepository.findConsultationsForDoctor(doctorId, { patientId }),
            this.testRequestRepository
                ? this.testRequestRepository.findPaginated({
                    page: 1,
                    limit: 200,
                    patientId,
                    doctorId,
                    sort: "newest",
                })
                : Promise.resolve({ items: [] }),
            this.testRecordRepository.findPaginated({
                page: 1,
                limit: 200,
                patientId,
                doctorId,
                bucket: "all",
                sort: "newest",
            }),
            shareMedicalRecordsConsent && this.medicalRecordRepository
                ? this.medicalRecordRepository.findPaginatedByPatient(patientId, {
                    page: 1,
                    limit: 200,
                    sort: "newest",
                })
                : Promise.resolve({ items: [] }),
            this.careRepository.findPrescriptionsForDoctor(doctorId, { patientId }),
            this.careRepository.findFollowUpsForDoctor(doctorId, { patientId }),
        ]);
        const patientAppointments = allDoctorAppointments.filter((apt) => extractId(apt.patientId) === patientId);
        return buildUnifiedCareTimeline({
            viewer: "doctor",
            patientId,
            lmpDate: relPatientObj?.lmpDate ?? patientUser?.lmpDate ?? null,
            sharePregnancyDetails,
            shareMedicalRecordsConsent,
            relationships: [activeRel],
            appointments: patientAppointments,
            consultations,
            testRequests: testRequestsResult.items,
            testRecords: testRecordsResult.items,
            medicalRecords: medicalRecordsResult.items,
            prescriptions,
            followUps,
        }, query);
    }
};
CareService = __decorate([
    injectable(),
    __param(0, inject(TYPES.CareRepository)),
    __param(1, inject(TYPES.PrimaryDoctorRepository)),
    __param(2, inject(TYPES.AppointmentRepository)),
    __param(3, inject(TYPES.DoctorRepository)),
    __param(4, inject(TYPES.TestRecordRepository)),
    __param(5, inject(TYPES.ScheduleRepository)),
    __param(6, inject(TYPES.UserRepository)),
    __param(7, inject(TYPES.StorageService)),
    __param(8, inject(TYPES.NotificationService)),
    __param(8, optional()),
    __param(9, inject(TYPES.TestRequestRepository)),
    __param(9, optional()),
    __param(10, inject(TYPES.MedicalRecordRepository)),
    __param(10, optional()),
    __metadata("design:paramtypes", [Object, Object, Object, Object, Object, Object, Object, Object, Object, Object, Object])
], CareService);
export { CareService };
//# sourceMappingURL=care.service.js.map