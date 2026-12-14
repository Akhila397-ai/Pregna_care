import "reflect-metadata";
import { injectable, inject } from "inversify";
import { Request, Response } from "express";
import { ZodError } from "zod";

import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import type { ITestRequestService } from "../../../services/testRequest/interface/ITestRequest.service.js";
import type { ITestRequestController } from "../interface/ITestRequest.controller.js";
import {
  reviewTestRequestSchema,
  submitTestRequestReportSchema,
  testRequestListQuerySchema,
} from "../../../validators/testRequest.validator.js";

@injectable()
export class TestRequestController implements ITestRequestController {
  constructor(
    @inject(TYPES.TestRequestService)
    private testRequestService: ITestRequestService
  ) {}

  private _handleError(res: Response, error: unknown, requestId: string): void {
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

  createOrder = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const doctorId = req.user!.userId;
      const result = await this.testRequestService.createTestRequests(
        doctorId,
        req.body
      );

      res.status(result.deduplicated ? HttpStatus.OK : HttpStatus.CREATED).json({
        success: true,
        message: HttpResponse.TEST_REQUEST_CREATED,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("TestRequestController.createOrder error:", error);
      this._handleError(res, error, requestId);
    }
  };

  getRequests = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const query = testRequestListQuerySchema.parse(req.query);
      const result = await this.testRequestService.getTestRequests(
        { userId: req.user!.userId, role: req.user!.role! },
        query
      );

      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("TestRequestController.getRequests error:", error);
      this._handleError(res, error, requestId);
    }
  };

  getRequestById = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const result = await this.testRequestService.getTestRequestById(
        { userId: req.user!.userId, role: req.user!.role! },
        req.params.requestId as string
      );

      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("TestRequestController.getRequestById error:", error);
      this._handleError(res, error, requestId);
    }
  };

  cancelRequest = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const result = await this.testRequestService.cancelTestRequest(
        req.user!.userId,
        req.params.requestId as string,
        req.body || {}
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.TEST_REQUEST_CANCELLED,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("TestRequestController.cancelRequest error:", error);
      this._handleError(res, error, requestId);
    }
  };

  submitReport = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const validated = submitTestRequestReportSchema.parse(req.body);
      const uploadedFiles: Express.Multer.File[] = [];
      if (req.file) {
        uploadedFiles.push(req.file);
      }
      if (req.files && !Array.isArray(req.files)) {
        const filesMap = req.files as Record<string, Express.Multer.File[]>;
        if (Array.isArray(filesMap.files)) {
          uploadedFiles.push(...filesMap.files);
        }
        if (Array.isArray(filesMap.file)) {
          uploadedFiles.push(...filesMap.file);
        }
      } else if (Array.isArray(req.files)) {
        uploadedFiles.push(...req.files);
      }

      const result = await this.testRequestService.submitReport(
        req.user!.userId,
        req.params.requestId as string,
        validated,
        uploadedFiles
      );

      res.status(HttpStatus.CREATED).json({
        success: true,
        message: HttpResponse.TEST_REQUEST_REPORT_SUBMITTED,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("TestRequestController.submitReport error:", error);
      this._handleError(res, error, requestId);
    }
  };

  reviewRequest = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const validated = reviewTestRequestSchema.parse(req.body);
      const result = await this.testRequestService.reviewTestRequest(
        req.user!.userId,
        req.params.requestId as string,
        validated
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message:
          validated.action === "request_additional_info"
            ? HttpResponse.TEST_REQUEST_ADDITIONAL_INFO
            : HttpResponse.TEST_REQUEST_REVIEWED,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("TestRequestController.reviewRequest error:", error);
      this._handleError(res, error, requestId);
    }
  };
}
