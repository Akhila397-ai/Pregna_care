import "reflect-metadata";
import { injectable, inject } from "inversify";
import { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { UnauthorizedError } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import type { IMedicalRecordService } from "../../../services/medicalRecord/interface/IMedicalRecord.service.js";
import type { IMedicalRecordController } from "../interface/IMedicalRecord.controller.js";
import {
  createMedicalRecordSchema,
  medicalRecordQuerySchema,
} from "../../../validators/medicalRecord.validator.js";

const formatContentDisposition = (
  disposition: "inline" | "attachment",
  fileName: string
): string => {
  const safeAscii = fileName.replace(/["\r\n\\]/g, "_") || "document";
  const encoded = encodeURIComponent(safeAscii);
  return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
};

@injectable()
export class MedicalRecordController implements IMedicalRecordController {
  constructor(
    @inject(TYPES.MedicalRecordService)
    private medicalRecordService: IMedicalRecordService
  ) {}

  uploadRecord = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const validated = createMedicalRecordSchema.parse(req.body);
      const data = await this.medicalRecordService.uploadRecord(
        req.user!.userId,
        validated,
        req.file
      );

      res.status(HttpStatus.CREATED).json({
        success: true,
        message: HttpResponse.MEDICAL_RECORD_UPLOADED,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getRecords = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = medicalRecordQuerySchema.parse(req.query);
      const data = await this.medicalRecordService.getPatientRecords(
        req.user!.userId,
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

  getPatientRecordsForDoctor = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = medicalRecordQuerySchema.parse(req.query);
      const data = await this.medicalRecordService.getPatientRecordsForDoctor(
        req.user!.userId,
        req.params.patientId as string,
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

  getRecordById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId || !req.user.role) {
        throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
      }

      const data = await this.medicalRecordService.getRecordById(
        {
          userId: req.user.userId,
          role: req.user.role,
        },
        req.params.id as string
      );

      res.status(HttpStatus.OK).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  viewRecord = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    await this.streamFile(req, res, next, "inline");
  };

  downloadRecord = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    await this.streamFile(req, res, next, "attachment");
  };

  private async streamFile(
    req: Request,
    res: Response,
    next: NextFunction,
    disposition: "inline" | "attachment"
  ): Promise<void> {
    try {
      if (!req.user?.userId || !req.user.role) {
        throw new UnauthorizedError(HttpResponse.UNAUTHORIZED);
      }

      if (req.query.mode === "url") {
        const signed = await this.medicalRecordService.getRecordSignedUrl(
          {
            userId: req.user.userId,
            role: req.user.role,
          },
          req.params.id as string,
          disposition
        );

        res.status(HttpStatus.OK).json({
          success: true,
          data: signed,
        });
        return;
      }

      const file = await this.medicalRecordService.getRecordFile(
        {
          userId: req.user.userId,
          role: req.user.role,
        },
        req.params.id as string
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
        logger.error("[MedicalRecordController] Stream error:", streamErr);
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
  }

  deleteRecord = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.medicalRecordService.deleteRecord(
        req.user!.userId,
        req.params.id as string
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.MEDICAL_RECORD_DELETED,
      });
    } catch (error) {
      next(error);
    }
  };
}
