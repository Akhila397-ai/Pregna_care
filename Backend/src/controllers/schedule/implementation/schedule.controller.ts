import 'reflect-metadata';
import { inject, injectable } from 'inversify';
import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { TYPES } from  '../../../container/types.js';
import type { IScheduleService } from '../../../services/schedule/interface/ISchedule.service.js';
import type { IScheduleController } from '../interface/ISchedule.controller.js';
import { HttpStatus } from '../../../constants/status.constant.js';
import { HttpResponse } from '../../../constants/messages.constant.js';
import { logger } from '../../../utils/logger.js';
import { AppError } from '../../../shared/errors/AppError.js';
import { dateQuerySchema } from '../../../validators/schedule.validator.js';


@injectable()
export class ScheduleController implements IScheduleController {
    constructor(@inject(TYPES.ScheduleSevice) private scheduleService: IScheduleService) {}

    getItems = async (req: Request, res: Response): Promise<void>  => {
        const requestId = req.id || "N/A";
        try {
            const { date } = dateQuerySchema.parse(req.query);
            const data = await this.scheduleService.getItems(req.user!.userId, date);
            res.status(HttpStatus.OK).json({ success: true, data})
        } catch (error: unknown) {
            logger.error("ScheduleController.getItems error:",error);
            this._handleError(res, error, requestId)
            
        }
    };

    createItems = async(req: Request, res: Response): Promise<void> => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.scheduleService.createItem(req.user!.userId, req.body);
            res.status(HttpStatus.CREATED).json({ success: true, data})
        } catch (error: unknown) {
            logger.error("ScheduleController.createItem error:", error)
            this._handleError(res, error, requestId)
            
        }
        
    };

    updateItems = async(req: Request, res: Response): Promise<void> => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.scheduleService.updateItem(req.user!.userId, req.params.id as string, req.body);
            res.status(HttpStatus.OK).json({ success: true, data})
        } catch (error: unknown) {
            logger.error("ScheduleController.updateItem")
            this._handleError(res, error, requestId)
            
        }
     };

     toggleItem = async(req: Request, res: Response): Promise<void> => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.scheduleService.toggleItem(req.user!.userId, req.params.id as string);
            res.status(HttpStatus.OK).json({ success: true, data})
        
        } catch (error: unknown) {
            logger.error("ScheduleController.toggleItem error:", error);
            this._handleError(res, error, requestId)
            
        }
         
     }

     deleteItems = async (req: Request, res: Response): Promise<void> => {
         const requestId = req.id || "N/A";
    try {
      await this.scheduleService.deleteItem(req.user!.userId, req.params.id as string);
      res.status(HttpStatus.OK).json({ success: true, message: "Task deleted." });
    } catch (error: unknown) {
      logger.error("ScheduleController.deleteItem error:", error);
      this._handleError(res, error, requestId);
    }
         
 }


      private _handleError(res: Response, error: unknown, requestId: string): void {
    if (error instanceof ZodError) {
      const message = error.issues[0]?.message || "Validation error.";
      res.status(HttpStatus.BAD_REQUEST).json({ success: false, message, error: message, requestId });
      return;
    }
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ success: false, message: error.message, error: error.message, requestId });
      return;
    }
    if (error instanceof Error) {
      res.status(HttpStatus.BAD_REQUEST).json({ success: false, message: error.message, error: error.message, requestId });
      return;
    }
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: HttpResponse.SERVER_ERROR,
      error: HttpResponse.SERVER_ERROR,
      requestId,
    });
  }
}