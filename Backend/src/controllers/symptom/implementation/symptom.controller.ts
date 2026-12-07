import "reflect-metadata";
import { injectable, inject } from "inversify";
import { Request, Response, NextFunction } from "express";

import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import type { ISymptomService } from "../../../services/symptom/interface/ISymptom.service.js";
import type { ISymptomController } from "../interface/ISymptom.controller.js";
import {
  symptomAnalyticsQuerySchema,
  symptomListQuerySchema,
} from "../../../validators/symptom.validator.js";

@injectable()
export class SymptomController implements ISymptomController {
  constructor(
    @inject(TYPES.SymptomService)
    private symptomService: ISymptomService
  ) {}

  createSymptom = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.symptomService.createSymptom(
        req.user!.userId,
        req.body
      );

      res.status(HttpStatus.CREATED).json({
        success: true,
        message: HttpResponse.SYMPTOM_CREATED,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  getSymptoms = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = symptomListQuerySchema.parse(req.query);
      const data = await this.symptomService.getSymptoms(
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

  getSymptomById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.symptomService.getSymptomById(
        req.user!.userId,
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

  updateSymptom = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const data = await this.symptomService.updateSymptom(
        req.user!.userId,
        req.params.id as string,
        req.body
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.SYMPTOM_UPDATED,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteSymptom = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.symptomService.deleteSymptom(
        req.user!.userId,
        req.params.id as string
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpResponse.SYMPTOM_DELETED,
      });
    } catch (error) {
      next(error);
    }
  };

  getAnalytics = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = symptomAnalyticsQuerySchema.parse(req.query);
      const data = await this.symptomService.getAnalytics(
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
}
