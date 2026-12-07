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
import { createMedicalRecordSchema, medicalRecordQuerySchema, } from "../../../validators/medicalRecord.validator.js";
const formatContentDisposition = (disposition, fileName) => {
    const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "document";
    const encoded = encodeURIComponent(safeAscii);
    return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
};
let MedicalRecordController = class MedicalRecordController {
    medicalRecordService;
    constructor(medicalRecordService) {
        this.medicalRecordService = medicalRecordService;
    }
    uploadRecord = async (req, res, next) => {
        try {
            const validated = createMedicalRecordSchema.parse(req.body);
            const data = await this.medicalRecordService.uploadRecord(req.user.userId, validated, req.file);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.MEDICAL_RECORD_UPLOADED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getRecords = async (req, res, next) => {
        try {
            const query = medicalRecordQuerySchema.parse(req.query);
            const data = await this.medicalRecordService.getPatientRecords(req.user.userId, query);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getPatientRecordsForDoctor = async (req, res, next) => {
        try {
            const query = medicalRecordQuerySchema.parse(req.query);
            const data = await this.medicalRecordService.getPatientRecordsForDoctor(req.user.userId, req.params.patientId, query);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getRecordById = async (req, res, next) => {
        try {
            if (!req.user?.userId || !req.user.role) {
                throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
            }
            const data = await this.medicalRecordService.getRecordById({
                userId: req.user.userId,
                role: req.user.role,
            }, req.params.id);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    viewRecord = async (req, res, next) => {
        await this.streamFile(req, res, next, "inline");
    };
    downloadRecord = async (req, res, next) => {
        await this.streamFile(req, res, next, "attachment");
    };
    async streamFile(req, res, next, disposition) {
        try {
            if (!req.user?.userId || !req.user.role) {
                throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
            }
            if (req.query.mode === "url") {
                const signed = await this.medicalRecordService.getRecordSignedUrl({
                    userId: req.user.userId,
                    role: req.user.role,
                }, req.params.id, disposition);
                res.status(HttpStatus.OK).json({
                    success: true,
                    data: signed,
                });
                return;
            }
            const file = await this.medicalRecordService.getRecordFile({
                userId: req.user.userId,
                role: req.user.role,
            }, req.params.id);
            res.setHeader("Content-Type", file.mimeType);
            res.setHeader("Content-Disposition", formatContentDisposition(disposition, file.fileName));
            res.setHeader("Content-Length", String(file.fileSize));
            res.setHeader("Cache-Control", "private, no-store, max-age=0");
            res.setHeader("X-Content-Type-Options", "nosniff");
            file.stream.on("error", (streamErr) => {
                logger.error("[MedicalRecordController] Stream error:", streamErr);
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
    }
    deleteRecord = async (req, res, next) => {
        try {
            await this.medicalRecordService.deleteRecord(req.user.userId, req.params.id);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.MEDICAL_RECORD_DELETED,
            });
        }
        catch (error) {
            next(error);
        }
    };
};
MedicalRecordController = __decorate([
    injectable(),
    __param(0, inject(TYPES.MedicalRecordService)),
    __metadata("design:paramtypes", [Object])
], MedicalRecordController);
export { MedicalRecordController };
//# sourceMappingURL=medicalRecord.controller.js.map