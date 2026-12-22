import "reflect-metadata";
import { injectable, inject } from "inversify";
import { Request, Response } from "express";

import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
import type { INotificationService } from "../../../services/notification/interface/INotification.service.js";
import type { INotificationController } from "../interface/INotification.controller.js";

@injectable()
export class NotificationController implements INotificationController {
  constructor(
    @inject(TYPES.NotificationService)
    private notificationService: INotificationService
  ) {}

  private _handleError(res: Response, error: unknown, requestId: string): void {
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

  getMyNotifications = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const result = await this.notificationService.getUserNotifications(
        req.user!.userId
      );
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("NotificationController.getMyNotifications error:", error);
      this._handleError(res, error, requestId);
    }
  };

  markAsRead = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const updated = await this.notificationService.markAsRead(
        req.user!.userId,
        req.params.notificationId as string
      );
      res.status(HttpStatus.OK).json({
        success: true,
        data: updated,
      });
    } catch (error: unknown) {
      logger.error("NotificationController.markAsRead error:", error);
      this._handleError(res, error, requestId);
    }
  };

  markAllAsRead = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const result = await this.notificationService.markAllAsRead(
        req.user!.userId
      );
      res.status(HttpStatus.OK).json({
        success: true,
        data: result,
      });
    } catch (error: unknown) {
      logger.error("NotificationController.markAllAsRead error:", error);
      this._handleError(res, error, requestId);
    }
  };

  getPreferences = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const prefs = await this.notificationService.getNotificationPreferences(
        req.user!.userId
      );
      res.status(HttpStatus.OK).json({
        success: true,
        data: prefs,
      });
    } catch (error: unknown) {
      logger.error("NotificationController.getPreferences error:", error);
      this._handleError(res, error, requestId);
    }
  };

  updatePreferences = async (req: Request, res: Response): Promise<void> => {
    const requestId = req.id || "N/A";
    try {
      const { pushNotificationsEnabled } = req.body as {
        pushNotificationsEnabled: boolean;
      };
      const prefs = await this.notificationService.updateNotificationPreferences(
        req.user!.userId,
        pushNotificationsEnabled
      );
      res.status(HttpStatus.OK).json({
        success: true,
        data: prefs,
      });
    } catch (error: unknown) {
      logger.error("NotificationController.updatePreferences error:", error);
      this._handleError(res, error, requestId);
    }
  };
}
