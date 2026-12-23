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
import { logger } from "../../../shared/logger/logger.js";
import { AppError, ValidationError } from "../../../shared/errors/AppError.js";
import { adminSubscriptionsQuerySchema, adminTestRequestQuerySchema, adminUserGrowthQuerySchema, } from "../../../validators/admin.validator.js";
let AdminController = class AdminController {
    adminService;
    constructor(adminService) {
        this.adminService = adminService;
    }
    handleError(error, req, res, fallbackMessage) {
        const requestId = req.id || 'N/A';
        if (error instanceof AppError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.message,
                errors: error.errors,
                requestId,
            });
            return;
        }
        if (error instanceof Error) {
            const statusCode = error.statusCode || HttpStatus.BAD_REQUEST;
            res.status(statusCode).json({
                success: false,
                message: error.message,
                error: error.message,
                requestId,
            });
            return;
        }
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: fallbackMessage || HttpResponse.SERVER_ERROR,
            error: fallbackMessage || HttpResponse.SERVER_ERROR,
            requestId,
        });
    }
    getAllUsers = async (req, res) => {
        try {
            const page = parseInt(req.query.page, 10) || 1;
            const limit = parseInt(req.query.limit, 10) || 10;
            const result = await this.adminService.getAllUsers(page, limit);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.getAllUsers error:", error);
            this.handleError(error, req, res, "Failed to fetch user list.");
        }
    };
    blockUser = async (req, res) => {
        try {
            const { userId } = req.params;
            const result = await this.adminService.blockUser(userId);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.blockUser error:", error);
            this.handleError(error, req, res, "Failed to block user.");
        }
    };
    unblockUser = async (req, res) => {
        try {
            const { userId } = req.params;
            const result = await this.adminService.unblockUser(userId);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.unblockUser error:", error);
            this.handleError(error, req, res, "Failed to unblock user.");
        }
    };
    deleteUser = async (req, res) => {
        try {
            const { userId } = req.params;
            const result = await this.adminService.deleteUser(userId);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.deleteUser error:", error);
            this.handleError(error, req, res, "Failed to remove user.");
        }
    };
    getAllDoctors = async (req, res) => {
        try {
            const page = parseInt(req.query.page, 10) || 1;
            const limit = parseInt(req.query.limit, 10) || 10;
            const result = await this.adminService.getAllDoctors(page, limit);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.getAllDoctors error:", error);
            this.handleError(error, req, res, "Failed to fetch doctors list.");
        }
    };
    verifyDoctor = async (req, res) => {
        try {
            const doctorId = req.params.doctorId || req.params.id;
            if (!doctorId) {
                throw new ValidationError("Doctor ID is required.");
            }
            const adminId = req.user.userId;
            const dto = req.body;
            if (!["approve", "reject", "more_documents_required", "under_review"].includes(dto.action)) {
                throw new ValidationError("Invalid doctor verification action.");
            }
            const result = await this.adminService.verifyDoctor(doctorId, adminId, dto);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.verifyDoctor error:", error);
            this.handleError(error, req, res, "Failed to verify doctor application.");
        }
    };
    approveDoctor = async (req, res) => {
        try {
            const doctorId = req.params.doctorId || req.params.id;
            const adminId = req.user.userId;
            const result = await this.adminService.approveDoctor(doctorId, adminId);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.approveDoctor error:", error);
            this.handleError(error, req, res, "Failed to approve doctor.");
        }
    };
    rejectDoctor = async (req, res) => {
        try {
            const doctorId = req.params.doctorId || req.params.id;
            const adminId = req.user.userId;
            const { rejectionReason } = req.body;
            const result = await this.adminService.rejectDoctor(doctorId, adminId, rejectionReason);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.rejectDoctor error:", error);
            this.handleError(error, req, res, "Failed to reject doctor.");
        }
    };
    blockDoctor = async (req, res) => {
        try {
            const doctorId = req.params.doctorId || req.params.id;
            const result = await this.adminService.blockDoctor(doctorId);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.blockDoctor error:", error);
            this.handleError(error, req, res, "Failed to block doctor.");
        }
    };
    unblockDoctor = async (req, res) => {
        try {
            const doctorId = req.params.doctorId || req.params.id;
            const result = await this.adminService.unblockDoctor(doctorId);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.unblockDoctor error:", error);
            this.handleError(error, req, res, "Failed to unblock doctor.");
        }
    };
    deleteDoctor = async (req, res) => {
        try {
            const doctorId = req.params.doctorId || req.params.id;
            const result = await this.adminService.deleteDoctor(doctorId);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.deleteDoctor error:", error);
            this.handleError(error, req, res, "Failed to remove doctor.");
        }
    };
    getDoctorDocumentUrl = async (req, res) => {
        try {
            const doctorId = (Array.isArray(req.params.doctorId) ? req.params.doctorId[0] : req.params.doctorId);
            const documentType = (Array.isArray(req.params.documentType) ? req.params.documentType[0] : req.params.documentType);
            const validTypes = [
                "degreeCertificate",
                "registrationCertificate",
                "governmentId",
            ];
            if (!validTypes.includes(documentType)) {
                throw new ValidationError(`Invalid document type requested.`);
            }
            const result = await this.adminService.getDoctorDocumentUrl(doctorId, documentType);
            res.status(HttpStatus.OK).json(result);
        }
        catch (error) {
            logger.error("AdminController.getDoctorDocumentUrl error:", error);
            this.handleError(error, req, res, "Failed to retrieve document URL.");
        }
    };
    getDoctorDocumentFile = async (req, res) => {
        try {
            const doctorId = (Array.isArray(req.params.doctorId) ? req.params.doctorId[0] : req.params.doctorId);
            const documentType = (Array.isArray(req.params.documentType) ? req.params.documentType[0] : req.params.documentType);
            const validTypes = [
                "degreeCertificate",
                "registrationCertificate",
                "governmentId",
            ];
            if (!validTypes.includes(documentType)) {
                throw new ValidationError("Invalid document type requested.");
            }
            const file = await this.adminService.getDoctorDocumentFile(doctorId, documentType);
            res.setHeader("Content-Type", file.mimeType);
            res.setHeader("Content-Disposition", `inline; filename="${file.fileName}"`);
            if (file.fileSize !== undefined) {
                res.setHeader("Content-Length", String(file.fileSize));
            }
            res.setHeader("Cache-Control", "private, no-store, max-age=0");
            res.setHeader("X-Content-Type-Options", "nosniff");
            file.stream.on("error", (streamErr) => {
                logger.error("AdminController.getDoctorDocumentFile stream error:", streamErr);
                if (!res.headersSent) {
                    this.handleError(streamErr, req, res, "Failed to stream verification document.");
                }
                else {
                    res.end();
                }
            });
            file.stream.pipe(res);
        }
        catch (error) {
            logger.error("AdminController.getDoctorDocumentFile error:", error);
            this.handleError(error, req, res, "Failed to retrieve verification document.");
        }
    };
    getDashboardStats = async (req, res) => {
        try {
            const stats = await this.adminService.getDashboardStats();
            res.status(HttpStatus.OK).json({
                success: true,
                message: "Dashboard statistics fetched successfully",
                data: stats,
            });
        }
        catch (error) {
            this.handleError(error, req, res, "failed to fetch dashhboard stats");
        }
    };
    getTestRequests = async (req, res) => {
        try {
            const query = adminTestRequestQuerySchema.parse(req.query);
            const data = await this.adminService.getTestRequests(query);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            logger.error("AdminController.getTestRequests error:", error);
            this.handleError(error, req, res, "Failed to fetch test requests.");
        }
    };
    getTestRequestById = async (req, res) => {
        try {
            const requestId = (Array.isArray(req.params.requestId)
                ? req.params.requestId[0]
                : req.params.requestId);
            const data = await this.adminService.getTestRequestById(requestId);
            res.status(HttpStatus.OK).json({
                success: true,
                data,
            });
        }
        catch (error) {
            logger.error("AdminController.getTestRequestById error:", error);
            this.handleError(error, req, res, "Failed to fetch test request details.");
        }
    };
    getTestRequestReportFile = async (req, res) => {
        try {
            const requestId = (Array.isArray(req.params.requestId)
                ? req.params.requestId[0]
                : req.params.requestId);
            const recordId = (Array.isArray(req.params.recordId)
                ? req.params.recordId[0]
                : req.params.recordId);
            const file = await this.adminService.getTestRequestReportFile(requestId, recordId);
            res.setHeader("Content-Type", file.mimeType);
            res.setHeader("Content-Disposition", `inline; filename="${file.fileName}"`);
            if (file.fileSize !== undefined) {
                res.setHeader("Content-Length", String(file.fileSize));
            }
            res.setHeader("Cache-Control", "private, no-store, max-age=0");
            res.setHeader("X-Content-Type-Options", "nosniff");
            file.stream.on("error", (streamErr) => {
                logger.error("AdminController.getTestRequestReportFile stream error:", streamErr);
                if (!res.headersSent) {
                    this.handleError(streamErr, req, res, "Failed to stream test request report.");
                }
                else {
                    res.end();
                }
            });
            file.stream.pipe(res);
        }
        catch (error) {
            logger.error("AdminController.getTestRequestReportFile error:", error);
            this.handleError(error, req, res, "Failed to retrieve test request report.");
        }
    };
    getPremiumOverview = async (req, res) => {
        try {
            const data = await this.adminService.getPremiumOverview();
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            logger.error("AdminController.getPremiumOverview error:", error);
            this.handleError(error, req, res, "Failed to fetch premium overview.");
        }
    };
    getAllPlans = async (req, res) => {
        try {
            const data = await this.adminService.getAllPlans();
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            logger.error("AdminController.getAllPlans error:", error);
            this.handleError(error, req, res, "Failed to fetch subscription plans.");
        }
    };
    createPlan = async (req, res) => {
        try {
            const data = await this.adminService.createPlan(req.body);
            res.status(HttpStatus.CREATED).json({
                success: true,
                message: "Subscription plan created successfully.",
                data,
            });
        }
        catch (error) {
            logger.error("AdminController.createPlan error:", error);
            this.handleError(error, req, res, "Failed to create subscription plan.");
        }
    };
    updatePlan = async (req, res) => {
        try {
            const planId = (Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId);
            const data = await this.adminService.updatePlan(planId, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                message: "Subscription plan updated successfully.",
                data,
            });
        }
        catch (error) {
            logger.error("AdminController.updatePlan error:", error);
            this.handleError(error, req, res, "Failed to update subscription plan.");
        }
    };
    getSubscriptions = async (req, res) => {
        try {
            const query = adminSubscriptionsQuerySchema.parse(req.query);
            const data = await this.adminService.getSubscriptions(query);
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            logger.error("AdminController.getSubscriptions error:", error);
            this.handleError(error, req, res, "Failed to fetch subscriptions.");
        }
    };
    getUserGrowthAnalytics = async (req, res) => {
        try {
            const { period } = adminUserGrowthQuerySchema.parse(req.query);
            const data = await this.adminService.getUserGrowthAnalytics(period);
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            logger.error("AdminController.getUserGrowthAnalytics error:", error);
            this.handleError(error, req, res, "Failed to fetch user growth analytics.");
        }
    };
};
AdminController = __decorate([
    injectable(),
    __param(0, inject(TYPES.AdminService)),
    __metadata("design:paramtypes", [Object])
], AdminController);
export { AdminController };
//# sourceMappingURL=admin.controller.js.map