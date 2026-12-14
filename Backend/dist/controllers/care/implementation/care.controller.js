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
import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { UnauthorizedError } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import { careTimelineQuerySchema } from "../../../validators/care.validator.js";
const formatContentDisposition = (disposition, fileName) => {
    const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "prescription";
    const encoded = encodeURIComponent(safeAscii);
    return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
};
let CareController = class CareController {
    careService;
    constructor(careService) {
        this.careService = careService;
    }
    // ── Patient Care Overview ──────────────────────────────
    getPatientCareOverview = async (req, res, next) => {
        try {
            const data = await this.careService.getPatientCareOverview(req.user.userId);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getSharedConsultationForPatient = async (req, res, next) => {
        try {
            const data = await this.careService.getSharedConsultationForPatient(req.user.userId, req.params.consultationId);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getSharedPrescriptionForPatient = async (req, res, next) => {
        try {
            const data = await this.careService.getSharedPrescriptionForPatient(req.user.userId, req.params.prescriptionId);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getPrescriptionDocument = async (req, res, next) => {
        try {
            if (!req.user?.userId || !req.user.role) {
                throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
            }
            const disposition = req.query.disposition === "attachment" ? "attachment" : "inline";
            if (req.query.mode === "url") {
                const signed = await this.careService.getPrescriptionDocumentSignedUrl({ userId: req.user.userId, role: req.user.role }, req.params.prescriptionId, disposition);
                res.status(HttpStatus.OK).json({
                    success: true,
                    data: signed,
                });
                return;
            }
            const file = await this.careService.getPrescriptionDocumentFile({ userId: req.user.userId, role: req.user.role }, req.params.prescriptionId);
            res.setHeader("Content-Type", file.mimeType);
            res.setHeader("Content-Disposition", formatContentDisposition(disposition, file.fileName));
            res.setHeader("Content-Length", String(file.fileSize));
            res.setHeader("Cache-Control", "private, no-store, max-age=0");
            res.setHeader("X-Content-Type-Options", "nosniff");
            file.stream.on("error", (streamErr) => {
                logger.error("[CareController] Prescription stream error:", streamErr);
                if (!res.headersSent) {
                    next(streamErr);
                }
                else {
                    res.end();
                }
            });
            file.stream.pipe(res);
        }
        catch (error) {
            next(error);
        }
    };
    completeFollowUpAsPatient = async (req, res, next) => {
        try {
            const data = await this.careService.completeFollowUpAsPatient(req.user.userId, req.params.followUpId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_FOLLOWUP_COMPLETED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    scheduleFollowUpAsPatient = async (req, res, next) => {
        try {
            const data = await this.careService.scheduleFollowUpAsPatient(req.user.userId, req.params.followUpId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_FOLLOWUP_SCHEDULED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    // ── Doctor Consultation Notes ──────────────────────────
    getDoctorConsultations = async (req, res, next) => {
        try {
            const patientId = typeof req.query.patientId === "string"
                ? req.query.patientId
                : undefined;
            const visibility = req.query.visibility === "private" ||
                req.query.visibility === "shared_with_patient"
                ? req.query.visibility
                : undefined;
            const data = await this.careService.getDoctorConsultations(req.user.userId, { patientId, visibility });
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    createConsultationNote = async (req, res, next) => {
        try {
            const data = await this.careService.createConsultationNote(req.user.userId, req.body);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.CARE_CONSULTATION_CREATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateConsultationNote = async (req, res, next) => {
        try {
            const data = await this.careService.updateConsultationNote(req.user.userId, req.params.consultationId, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_CONSULTATION_UPDATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    shareConsultationNote = async (req, res, next) => {
        try {
            const data = await this.careService.shareConsultationNote(req.user.userId, req.params.consultationId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_CONSULTATION_SHARED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    deleteConsultationNote = async (req, res, next) => {
        try {
            await this.careService.deleteConsultationNote(req.user.userId, req.params.consultationId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_CONSULTATION_DELETED,
            });
        }
        catch (error) {
            next(error);
        }
    };
    // ── Doctor Prescriptions ───────────────────────────────
    getDoctorPrescriptions = async (req, res, next) => {
        try {
            const patientId = typeof req.query.patientId === "string"
                ? req.query.patientId
                : undefined;
            const status = typeof req.query.status === "string"
                ? req.query.status
                : undefined;
            const visibility = req.query.visibility === "private" ||
                req.query.visibility === "shared_with_patient"
                ? req.query.visibility
                : undefined;
            const data = await this.careService.getDoctorPrescriptions(req.user.userId, { patientId, status, visibility });
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    createPrescription = async (req, res, next) => {
        try {
            const data = await this.careService.createPrescription(req.user.userId, req.body);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.CARE_PRESCRIPTION_CREATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    updatePrescription = async (req, res, next) => {
        try {
            const data = await this.careService.updatePrescription(req.user.userId, req.params.prescriptionId, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_PRESCRIPTION_UPDATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    sharePrescription = async (req, res, next) => {
        try {
            const data = await this.careService.sharePrescription(req.user.userId, req.params.prescriptionId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_PRESCRIPTION_SHARED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    discontinuePrescription = async (req, res, next) => {
        try {
            const data = await this.careService.discontinuePrescription(req.user.userId, req.params.prescriptionId, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_PRESCRIPTION_DISCONTINUED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    uploadPrescriptionDocument = async (req, res, next) => {
        try {
            const data = await this.careService.uploadPrescriptionDocument(req.user.userId, req.params.prescriptionId, req.file);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_PRESCRIPTION_DOC_UPLOADED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    deletePrescription = async (req, res, next) => {
        try {
            await this.careService.deletePrescription(req.user.userId, req.params.prescriptionId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_PRESCRIPTION_DELETED,
            });
        }
        catch (error) {
            next(error);
        }
    };
    // ── Doctor Follow-Up Recommendations ─────────────────────
    getDoctorFollowUps = async (req, res, next) => {
        try {
            const patientId = typeof req.query.patientId === "string"
                ? req.query.patientId
                : undefined;
            const status = typeof req.query.status === "string"
                ? req.query.status
                : undefined;
            const visibility = req.query.visibility === "private" ||
                req.query.visibility === "shared_with_patient"
                ? req.query.visibility
                : undefined;
            const data = await this.careService.getDoctorFollowUps(req.user.userId, {
                patientId,
                status,
                visibility,
            });
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    createFollowUp = async (req, res, next) => {
        try {
            const data = await this.careService.createFollowUp(req.user.userId, req.body);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.CARE_FOLLOWUP_CREATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateFollowUp = async (req, res, next) => {
        try {
            const data = await this.careService.updateFollowUp(req.user.userId, req.params.followUpId, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_FOLLOWUP_UPDATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    shareFollowUp = async (req, res, next) => {
        try {
            const data = await this.careService.shareFollowUp(req.user.userId, req.params.followUpId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_FOLLOWUP_SHARED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    deleteFollowUp = async (req, res, next) => {
        try {
            await this.careService.deleteFollowUp(req.user.userId, req.params.followUpId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.CARE_FOLLOWUP_DELETED,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getPatientPregnancyCareTimeline = async (req, res, next) => {
        try {
            const parsedQuery = careTimelineQuerySchema.parse(req.query);
            const data = await this.careService.getPatientPregnancyCareTimeline(req.user.userId, parsedQuery);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getDoctorPatientCareTimeline = async (req, res, next) => {
        try {
            const parsedQuery = careTimelineQuerySchema.parse(req.query);
            const data = await this.careService.getDoctorPatientCareTimeline(req.user.userId, req.params.patientId, parsedQuery);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
};
CareController = __decorate([
    injectable(),
    __param(0, inject(TYPES.CareService)),
    __metadata("design:paramtypes", [Object])
], CareController);
export { CareController };
//# sourceMappingURL=care.controller.js.map