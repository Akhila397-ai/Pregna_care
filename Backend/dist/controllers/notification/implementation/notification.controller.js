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
import { AppError } from "../../../shared/errors/AppError.js";
import { logger } from "../../../shared/logger/logger.js";
let NotificationController = class NotificationController {
    notificationService;
    constructor(notificationService) {
        this.notificationService = notificationService;
    }
    _handleError(res, error, requestId) {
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
    getMyNotifications = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const result = await this.notificationService.getUserNotifications(req.user.userId);
            res.status(HttpStatus.OK).json({
                success: true,
                data: result,
            });
        }
        catch (error) {
            logger.error("NotificationController.getMyNotifications error:", error);
            this._handleError(res, error, requestId);
        }
    };
    markAsRead = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const updated = await this.notificationService.markAsRead(req.user.userId, req.params.notificationId);
            res.status(HttpStatus.OK).json({
                success: true,
                data: updated,
            });
        }
        catch (error) {
            logger.error("NotificationController.markAsRead error:", error);
            this._handleError(res, error, requestId);
        }
    };
    markAllAsRead = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const result = await this.notificationService.markAllAsRead(req.user.userId);
            res.status(HttpStatus.OK).json({
                success: true,
                data: result,
            });
        }
        catch (error) {
            logger.error("NotificationController.markAllAsRead error:", error);
            this._handleError(res, error, requestId);
        }
    };
    getPreferences = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const prefs = await this.notificationService.getNotificationPreferences(req.user.userId);
            res.status(HttpStatus.OK).json({
                success: true,
                data: prefs,
            });
        }
        catch (error) {
            logger.error("NotificationController.getPreferences error:", error);
            this._handleError(res, error, requestId);
        }
    };
    updatePreferences = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const { pushNotificationsEnabled } = req.body;
            const prefs = await this.notificationService.updateNotificationPreferences(req.user.userId, pushNotificationsEnabled);
            res.status(HttpStatus.OK).json({
                success: true,
                data: prefs,
            });
        }
        catch (error) {
            logger.error("NotificationController.updatePreferences error:", error);
            this._handleError(res, error, requestId);
        }
    };
};
NotificationController = __decorate([
    injectable(),
    __param(0, inject(TYPES.NotificationService)),
    __metadata("design:paramtypes", [Object])
], NotificationController);
export { NotificationController };
//# sourceMappingURL=notification.controller.js.map