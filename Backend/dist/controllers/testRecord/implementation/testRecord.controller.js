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
import { testListQuerySchema } from "../../../validators/testRecord.validator.js";
const formatContentDisposition = (disposition, fileName) => {
    const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "report";
    const encoded = encodeURIComponent(safeAscii);
    return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
};
let TestRecordController = class TestRecordController {
    testRecordService;
    constructor(testRecordService) {
        this.testRecordService = testRecordService;
    }
    getAssignedPatients = async (req, res, next) => {
        try {
            const data = await this.testRecordService.getAssignedPatients(req.user.userId);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    createTest = async (req, res, next) => {
        try {
            const data = await this.testRecordService.createTest(req.user.userId, req.body);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.TEST_CREATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getTests = async (req, res, next) => {
        try {
            if (!req.user?.userId || !req.user.role) {
                throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
            }
            const query = testListQuerySchema.parse(req.query);
            const data = await this.testRecordService.getTests({ userId: req.user.userId, role: req.user.role }, query);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getTestById = async (req, res, next) => {
        try {
            if (!req.user?.userId || !req.user.role) {
                throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
            }
            const data = await this.testRecordService.getTestById({ userId: req.user.userId, role: req.user.role }, req.params.testId);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateTest = async (req, res, next) => {
        try {
            const data = await this.testRecordService.updateTest(req.user.userId, req.params.testId, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.TEST_UPDATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateTestStatus = async (req, res, next) => {
        try {
            const data = await this.testRecordService.updateTestStatus(req.user.userId, req.params.testId, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.TEST_STATUS_UPDATED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    uploadReport = async (req, res, next) => {
        try {
            const data = await this.testRecordService.uploadReport(req.user.userId, req.params.testId, req.file);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.TEST_REPORT_UPLOADED,
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getReport = async (req, res, next) => {
        try {
            if (!req.user?.userId || !req.user.role) {
                throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
            }
            const disposition = req.query.disposition === "attachment" ? "attachment" : "inline";
            if (req.query.mode === "url") {
                const signed = await this.testRecordService.getReportSignedUrl({ userId: req.user.userId, role: req.user.role }, req.params.testId, disposition);
                res.status(HttpStatus.OK).json({
                    success: true,
                    data: signed,
                });
                return;
            }
            const file = await this.testRecordService.getReportFile({ userId: req.user.userId, role: req.user.role }, req.params.testId);
            res.setHeader("Content-Type", file.mimeType);
            res.setHeader("Content-Disposition", formatContentDisposition(disposition, file.fileName));
            res.setHeader("Content-Length", String(file.fileSize));
            res.setHeader("Cache-Control", "private, no-store, max-age=0");
            res.setHeader("X-Content-Type-Options", "nosniff");
            file.stream.on("error", (streamErr) => {
                logger.error("[TestRecordController] Report stream error:", streamErr);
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
    deleteTest = async (req, res, next) => {
        try {
            await this.testRecordService.deleteTest(req.user.userId, req.params.testId);
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.TEST_DELETED,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getAdminOverview = async (_req, res, next) => {
        try {
            const data = await this.testRecordService.getAdminOverview();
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
TestRecordController = __decorate([
    injectable(),
    __param(0, inject(TYPES.TestRecordService)),
    __metadata("design:paramtypes", [Object])
], TestRecordController);
export { TestRecordController };
//# sourceMappingURL=testRecord.controller.js.map