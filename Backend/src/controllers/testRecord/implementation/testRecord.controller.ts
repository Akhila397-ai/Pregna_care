import "reflect-metadata";
import { injectable, inject } from "inversify";
import { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { UnauthorizedError } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import type { ITestRecordService } from "../../../services/testRecord/interface/ITestRecord.service.js";
import type { ITestRecordController } from "../interface/ITestRecord.controller.js";
import { testListQuerySchema } from "../../../validators/testRecord.validator.js";

const formatContentDisposition = (
  disposition: "inline" | "attachment",
  fileName: string
): string => {
  const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "report";
  const encoded = encodeURIComponent(safeAscii);
  return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
};

@injectable()
export class TestRecordController implements ITestRecordController {
  constructor(
    @inject(TYPES.TestRecordService)
    private testRecordService: ITestRecordService
  ) {}

  getAssignedPatients = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.testRecordService.getAssignedPatients(
        req.user!.userId
      );

      res.status(HttpStatus.OK).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  createTest = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.testRecordService.createTest(
        req.user!.userId,
        req.body
      );

      res.status(HttpStatus.CREATED).json({
        success: true,
        message: HttpResponse.TEST_CREATED,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getTests = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId || !req.user.role) {
        throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
      }

      const query = testListQuerySchema.parse(req.query);
      const data = await this.testRecordService.getTests(
        { userId: req.user.userId, role: req.user.role },
        query
      );

      res.status(HttpStatus.OK).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getTestById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId || !req.user.role) {
        throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
      }

      const data = await this.testRecordService.getTestById(
        { userId: req.user.userId, role: req.user.role },
        req.params.testId as string
      );

      res.status(HttpStatus.OK).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  updateTest = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.testRecordService.updateTest(
        req.user!.userId,
        req.params.testId as string,
        req.body
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.TEST_UPDATED,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  updateTestStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.testRecordService.updateTestStatus(
        req.user!.userId,
        req.params.testId as string,
        req.body
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.TEST_STATUS_UPDATED,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  uploadReport = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.testRecordService.uploadReport(
        req.user!.userId,
        req.params.testId as string,
        req.file
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.TEST_REPORT_UPLOADED,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getReport = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId || !req.user.role) {
        throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
      }

      const disposition =
        req.query.disposition === "attachment" ? "attachment" : "inline";

      if (req.query.mode === "url") {
        const signed = await this.testRecordService.getReportSignedUrl(
          { userId: req.user.userId, role: req.user.role },
          req.params.testId as string,
          disposition
        );

        res.status(HttpStatus.OK).json({
          success: true,
          data: signed,
        });
        return;
      }

      const file = await this.testRecordService.getReportFile(
        { userId: req.user.userId, role: req.user.role },
        req.params.testId as string
      );

      res.setHeader("Content-Type", file.mimeType);
      res.setHeader(
        "Content-Disposition",
        formatContentDisposition(disposition, file.fileName)
      );
      res.setHeader("Content-Length", String(file.fileSize));
      res.setHeader("Cache-Control", "private, no-store, max-age=0");
      res.setHeader("X-Content-Type-Options", "nosniff");

      file.stream.on("error", (streamErr: unknown) => {
        logger.error("[TestRecordController] Report stream error:", streamErr);
        if (!res.headersSent) {
          next(streamErr);
        } else {
          res.end();
        }
      });

      file.stream.pipe(res);
    } catch (error) {
      next(error);
    }
  };

  deleteTest = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.testRecordService.deleteTest(
        req.user!.userId,
        req.params.testId as string
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.TEST_DELETED,
      });
    } catch (error) {
      next(error);
    }
  };

  getAdminOverview = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.testRecordService.getAdminOverview();

      res.status(HttpStatus.OK).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}
