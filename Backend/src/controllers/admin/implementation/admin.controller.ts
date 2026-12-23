import "reflect-metadata";
import { injectable, inject } from "inversify";
import { Request, Response } from "express";
import { TYPES } from "../../../container/types.js";
import type { IAdminService } from "../../../services/admin/interface/IAdmin.service.js";
import { IAdminController } from "../interface/IAdmin.controller.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { DocumentType } from "../../../services/admin/interface/IAdmin.service.js";
import { logger } from "../../../shared/logger/logger.js";
import { AppError, ValidationError } from "../../../shared/errors/AppError.js";
import {
  adminSubscriptionsQuerySchema,
  adminTestRequestQuerySchema,
  adminUserGrowthQuerySchema,
} from "../../../validators/admin.validator.js";

@injectable()
export class AdminController implements IAdminController {
  constructor(
    @inject(TYPES.AdminService) private adminService: IAdminService
  ) {}

  private handleError(error: unknown, req: Request, res: Response, fallbackMessage: string): void {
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
      const statusCode = (error as any).statusCode || HttpStatus.BAD_REQUEST;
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

  getAllUsers = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 10;
      const result = await this.adminService.getAllUsers(page, limit);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.getAllUsers error:", error);
      this.handleError(error, req, res, "Failed to fetch user list.");
    }
  };

  blockUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const result = await this.adminService.blockUser(userId as string);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.blockUser error:", error);
      this.handleError(error, req, res, "Failed to block user.");
    }
  };

  unblockUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const result = await this.adminService.unblockUser(userId as string);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.unblockUser error:", error);
      this.handleError(error, req, res, "Failed to unblock user.");
    }
  };

  deleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const result = await this.adminService.deleteUser(userId as string);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.deleteUser error:", error);
      this.handleError(error, req, res, "Failed to remove user.");
    }
  };

  getAllDoctors = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 10;
      const result = await this.adminService.getAllDoctors(page, limit);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.getAllDoctors error:", error);
      this.handleError(error, req, res, "Failed to fetch doctors list.");
    }
  };

  verifyDoctor = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = req.params.doctorId || req.params.id;
      if (!doctorId) {
        throw new ValidationError("Doctor ID is required.");
      }
      const adminId = req.user!.userId;
      const dto = req.body;

      if (!["approve", "reject", "more_documents_required", "under_review"].includes(dto.action)) {
        throw new ValidationError("Invalid doctor verification action.");
      }
      const result = await this.adminService.verifyDoctor(doctorId as string, adminId as string, dto);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.verifyDoctor error:", error);
      this.handleError(error, req, res, "Failed to verify doctor application.");
    }
  };

  approveDoctor = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = req.params.doctorId || req.params.id;
      const adminId = req.user!.userId;
      const result = await this.adminService.approveDoctor(doctorId as string, adminId as string);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.approveDoctor error:", error);
      this.handleError(error, req, res, "Failed to approve doctor.");
    }
  };

  rejectDoctor = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = req.params.doctorId || req.params.id;
      const adminId = req.user!.userId;
      const { rejectionReason } = req.body as { rejectionReason?: string };
      const result = await this.adminService.rejectDoctor(
        doctorId as string,
        adminId as string,
        rejectionReason
      );
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.rejectDoctor error:", error);
      this.handleError(error, req, res, "Failed to reject doctor.");
    }
  };

  blockDoctor = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = req.params.doctorId || req.params.id;
      const result = await this.adminService.blockDoctor(doctorId as string);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.blockDoctor error:", error);
      this.handleError(error, req, res, "Failed to block doctor.");
    }
  };

  unblockDoctor = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = req.params.doctorId || req.params.id;
      const result = await this.adminService.unblockDoctor(doctorId as string);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.unblockDoctor error:", error);
      this.handleError(error, req, res, "Failed to unblock doctor.");
    }
  };

  deleteDoctor = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = req.params.doctorId || req.params.id;
      const result = await this.adminService.deleteDoctor(doctorId as string);
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.deleteDoctor error:", error);
      this.handleError(error, req, res, "Failed to remove doctor.");
    }
  };

  getDoctorDocumentUrl = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = (Array.isArray(req.params.doctorId) ? req.params.doctorId[0] : req.params.doctorId) as string;
      const documentType = (Array.isArray(req.params.documentType) ? req.params.documentType[0] : req.params.documentType) as string;

      const validTypes: DocumentType[] = [
        "degreeCertificate",
        "registrationCertificate",
        "governmentId",
      ];
      if (!validTypes.includes(documentType as DocumentType)) {
        throw new ValidationError(`Invalid document type requested.`);
      }

      const result = await this.adminService.getDoctorDocumentUrl(
        doctorId,
        documentType as DocumentType
      );
      res.status(HttpStatus.OK).json(result);
    } catch (error: unknown) {
      logger.error("AdminController.getDoctorDocumentUrl error:", error);
      this.handleError(error, req, res, "Failed to retrieve document URL.");
    }
  };

  getDoctorDocumentFile = async (req: Request, res: Response): Promise<void> => {
    try {
      const doctorId = (Array.isArray(req.params.doctorId) ? req.params.doctorId[0] : req.params.doctorId) as string;
      const documentType = (Array.isArray(req.params.documentType) ? req.params.documentType[0] : req.params.documentType) as string;

      const validTypes: DocumentType[] = [
        "degreeCertificate",
        "registrationCertificate",
        "governmentId",
      ];
      if (!validTypes.includes(documentType as DocumentType)) {
        throw new ValidationError("Invalid document type requested.");
      }

      const file = await this.adminService.getDoctorDocumentFile(
        doctorId,
        documentType as DocumentType
      );

      res.setHeader("Content-Type", file.mimeType);
      res.setHeader("Content-Disposition", `inline; filename="${file.fileName}"`);
      if (file.fileSize !== undefined) {
        res.setHeader("Content-Length", String(file.fileSize));
      }
      res.setHeader("Cache-Control", "private, no-store, max-age=0");
      res.setHeader("X-Content-Type-Options", "nosniff");

      file.stream.on("error", (streamErr: unknown) => {
        logger.error("AdminController.getDoctorDocumentFile stream error:", streamErr);
        if (!res.headersSent) {
          this.handleError(streamErr, req, res, "Failed to stream verification document.");
        } else {
          res.end();
        }
      });

      file.stream.pipe(res);
    } catch (error: unknown) {
      logger.error("AdminController.getDoctorDocumentFile error:", error);
      this.handleError(error, req, res, "Failed to retrieve verification document.");
    }
  };

  getDashboardStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const stats = await this.adminService.getDashboardStats();

      res.status(HttpStatus.OK).json({
        success: true,
        message: "Dashboard statistics fetched successfully",
        data: stats,
      })
    } catch (error: unknown) {
      this.handleError(error,req,res,"failed to fetch dashhboard stats")
    }
  };

  getTestRequests = async (req: Request, res: Response): Promise<void> => {
    try {
      const query = adminTestRequestQuerySchema.parse(req.query);
      const data = await this.adminService.getTestRequests(query);
      res.status(HttpStatus.OK).json({
        success: true,
        data,
      });
    } catch (error: unknown) {
      logger.error("AdminController.getTestRequests error:", error);
      this.handleError(error, req, res, "Failed to fetch test requests.");
    }
  };

  getTestRequestById = async (req: Request, res: Response): Promise<void> => {
    try {
      const requestId = (
        Array.isArray(req.params.requestId)
          ? req.params.requestId[0]
          : req.params.requestId
      ) as string;
      const data = await this.adminService.getTestRequestById(requestId);
      res.status(HttpStatus.OK).json({
        success: true,
        data,
      });
    } catch (error: unknown) {
      logger.error("AdminController.getTestRequestById error:", error);
      this.handleError(error, req, res, "Failed to fetch test request details.");
    }
  };

  getTestRequestReportFile = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const requestId = (
        Array.isArray(req.params.requestId)
          ? req.params.requestId[0]
          : req.params.requestId
      ) as string;
      const recordId = (
        Array.isArray(req.params.recordId)
          ? req.params.recordId[0]
          : req.params.recordId
      ) as string;

      const file = await this.adminService.getTestRequestReportFile(
        requestId,
        recordId
      );

      res.setHeader("Content-Type", file.mimeType);
      res.setHeader("Content-Disposition", `inline; filename="${file.fileName}"`);
      if (file.fileSize !== undefined) {
        res.setHeader("Content-Length", String(file.fileSize));
      }
      res.setHeader("Cache-Control", "private, no-store, max-age=0");
      res.setHeader("X-Content-Type-Options", "nosniff");

      file.stream.on("error", (streamErr: unknown) => {
        logger.error(
          "AdminController.getTestRequestReportFile stream error:",
          streamErr
        );
        if (!res.headersSent) {
          this.handleError(
            streamErr,
            req,
            res,
            "Failed to stream test request report."
          );
        } else {
          res.end();
        }
      });

      file.stream.pipe(res);
    } catch (error: unknown) {
      logger.error("AdminController.getTestRequestReportFile error:", error);
      this.handleError(
        error,
        req,
        res,
        "Failed to retrieve test request report."
      );
    }
  };

  getPremiumOverview = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await this.adminService.getPremiumOverview();
      res.status(HttpStatus.OK).json({ success: true, data });
    } catch (error: unknown) {
      logger.error("AdminController.getPremiumOverview error:", error);
      this.handleError(error, req, res, "Failed to fetch premium overview.");
    }
  };

  getAllPlans = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await this.adminService.getAllPlans();
      res.status(HttpStatus.OK).json({ success: true, data });
    } catch (error: unknown) {
      logger.error("AdminController.getAllPlans error:", error);
      this.handleError(error, req, res, "Failed to fetch subscription plans.");
    }
  };

  createPlan = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await this.adminService.createPlan(req.body);
      res.status(HttpStatus.CREATED).json({
        success: true,
        message: "Subscription plan created successfully.",
        data,
      });
    } catch (error: unknown) {
      logger.error("AdminController.createPlan error:", error);
      this.handleError(error, req, res, "Failed to create subscription plan.");
    }
  };

  updatePlan = async (req: Request, res: Response): Promise<void> => {
    try {
      const planId = (
        Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId
      ) as string;
      const data = await this.adminService.updatePlan(planId, req.body);
      res.status(HttpStatus.OK).json({
        success: true,
        message: "Subscription plan updated successfully.",
        data,
      });
    } catch (error: unknown) {
      logger.error("AdminController.updatePlan error:", error);
      this.handleError(error, req, res, "Failed to update subscription plan.");
    }
  };

  getSubscriptions = async (req: Request, res: Response): Promise<void> => {
    try {
      const query = adminSubscriptionsQuerySchema.parse(req.query);
      const data = await this.adminService.getSubscriptions(query);
      res.status(HttpStatus.OK).json({ success: true, data });
    } catch (error: unknown) {
      logger.error("AdminController.getSubscriptions error:", error);
      this.handleError(error, req, res, "Failed to fetch subscriptions.");
    }
  };

  getUserGrowthAnalytics = async (req: Request, res: Response): Promise<void> => {
    try {
      const { period } = adminUserGrowthQuerySchema.parse(req.query);
      const data = await this.adminService.getUserGrowthAnalytics(period);
      res.status(HttpStatus.OK).json({ success: true, data });
    } catch (error: unknown) {
      logger.error("AdminController.getUserGrowthAnalytics error:", error);
      this.handleError(error, req, res, "Failed to fetch user growth analytics.");
    }
  };
}
