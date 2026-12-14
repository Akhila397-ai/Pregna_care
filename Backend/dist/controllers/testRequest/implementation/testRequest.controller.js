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
import { ZodError } from "zod";
import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import { reviewTestRequestSchema, submitTestRequestReportSchema, testRequestListQuerySchema, } from "../../../validators/testRequest.validator.js";
let TestRequestController = class TestRequestController {
    testRequestService;
    constructor(testRequestService) {
        this.testRequestService = testRequestService;
    }
    _handleError(res, error, requestId) {
        if (error instanceof ZodError) {
            const firstIssue = error.issues[0]?.message || HttpResponse.BAD_REQUEST;
            res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message: firstIssue,
                error: firstIssue,
                requestId,
            });
            return;
        }
        if (error instanceof AppError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.message,
                requestId,
            });
            return;
        }
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: HttpResponse.SERVER_ERROR,
            error: HttpResponse.SERVER_ERROR,
            requestId,
        });
    }
    createOrder = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const doctorId = req.user.userId;
            const result = await this.testRequestService.createTestRequests(doctorId, req.body);
            res.status(result.deduplicated ? HttpStatus.OK : HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.TEST_REQUEST_CREATED,
                data: result,
            });
        }
        catch (error) {
            logger.error("TestRequestController.createOrder error:", error);
            this._handleError(res, error, requestId);
        }
    };
    getRequests = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const query = testRequestListQuerySchema.parse(req.query);
            const result = await this.testRequestService.getTestRequests({ userId: req.user.userId, role: req.user.role }, query);
            res.status(HttpStatus.OK).json({
                success: true,
                data: result,
            });
        }
        catch (error) {
            logger.error("TestRequestController.getRequests error:", error);
            this._handleError(res, error, requestId);
        }
    };
    getRequestById = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const result = await this.testRequestService.getTestRequestById({ userId: req.user.userId, role: req.user.role }, req.params.requestId);
            res.status(HttpStatus.OK).json({
                success: true,
                data: result,
            });
        }
        catch (error) {
            logger.error("TestRequestController.getRequestById error:", error);
            this._handleError(res, error, requestId);
        }
    };
    cancelRequest = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const result = await this.testRequestService.cancelTestRequest(req.user.userId, req.params.requestId, req.body || {});
            res.status(HttpStatus.OK).json({
                success: true,
                message: HttpResponse.TEST_REQUEST_CANCELLED,
                data: result,
            });
        }
        catch (error) {
            logger.error("TestRequestController.cancelRequest error:", error);
            this._handleError(res, error, requestId);
        }
    };
    submitReport = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const validated = submitTestRequestReportSchema.parse(req.body);
            const uploadedFiles = [];
            if (req.file) {
                uploadedFiles.push(req.file);
            }
            if (req.files && !Array.isArray(req.files)) {
                const filesMap = req.files;
                if (Array.isArray(filesMap.files)) {
                    uploadedFiles.push(...filesMap.files);
                }
                if (Array.isArray(filesMap.file)) {
                    uploadedFiles.push(...filesMap.file);
                }
            }
            else if (Array.isArray(req.files)) {
                uploadedFiles.push(...req.files);
            }
            const result = await this.testRequestService.submitReport(req.user.userId, req.params.requestId, validated, uploadedFiles);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: HttpResponse.TEST_REQUEST_REPORT_SUBMITTED,
                data: result,
            });
        }
        catch (error) {
            logger.error("TestRequestController.submitReport error:", error);
            this._handleError(res, error, requestId);
        }
    };
    reviewRequest = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const validated = reviewTestRequestSchema.parse(req.body);
            const result = await this.testRequestService.reviewTestRequest(req.user.userId, req.params.requestId, validated);
            res.status(HttpStatus.OK).json({
                success: true,
                message: validated.action === "request_additional_info"
                    ? HttpResponse.TEST_REQUEST_ADDITIONAL_INFO
                    : HttpResponse.TEST_REQUEST_REVIEWED,
                data: result,
            });
        }
        catch (error) {
            logger.error("TestRequestController.reviewRequest error:", error);
            this._handleError(res, error, requestId);
        }
    };
};
TestRequestController = __decorate([
    injectable(),
    __param(0, inject(TYPES.TestRequestService)),
    __metadata("design:paramtypes", [Object])
], TestRequestController);
export { TestRequestController };
//# sourceMappingURL=testRequest.controller.js.map