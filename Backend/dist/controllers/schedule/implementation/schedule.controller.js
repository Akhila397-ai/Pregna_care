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
import { inject, injectable } from "inversify";
import { ZodError } from "zod";
import { TYPES } from "../../../container/types.js";
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { logger } from "../../../utils/logger.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { dateQuerySchema, dateRangeQuerySchema } from "../../../validators/schedule.validator.js";
let ScheduleController = class ScheduleController {
    scheduleService;
    constructor(scheduleService) {
        this.scheduleService = scheduleService;
    }
    // GET TASKS FOR SELECTED DATE
    getItems = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const { date } = dateQuerySchema.parse(req.query);
            const data = await this.scheduleService.getItems(req.user.userId, date);
            res.status(HttpStatus.OK).json({
                success: true,
                data
            });
        }
        catch (error) {
            logger.error("ScheduleController.getItems error:", error);
            this._handleError(res, error, requestId);
        }
    };
    // GET TASKS BETWEEN TWO DATES
    getItemsBetweenDates = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const { startDate, endDate } = dateRangeQuerySchema.parse(req.query);
            const data = await this.scheduleService.getItemsBetweenDates(req.user.userId, startDate, endDate);
            res.status(HttpStatus.OK).json({
                success: true,
                data
            });
        }
        catch (error) {
            logger.error("ScheduleController.getItemsBetweenDates error:", error);
            this._handleError(res, error, requestId);
        }
    };
    // CREATE TASK
    createItems = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            // req.body is already validated by validateBody middleware
            const data = await this.scheduleService.createItem(req.user.userId, req.body);
            res.status(HttpStatus.CREATED).json({
                success: true,
                data
            });
        }
        catch (error) {
            logger.error("ScheduleController.createItems error:", error);
            this._handleError(res, error, requestId);
        }
    };
    // UPDATE TASK
    updateItems = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            // req.body is already validated by validateBody middleware
            const data = await this.scheduleService.updateItem(req.user.userId, req.params.id, req.body);
            res.status(HttpStatus.OK).json({
                success: true,
                data
            });
        }
        catch (error) {
            logger.error("ScheduleController.updateItems error:", error);
            this._handleError(res, error, requestId);
        }
    };
    // COMPLETE OR UNCOMPLETE TASK
    toggleItem = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.scheduleService.toggleItem(req.user.userId, req.params.id);
            res.status(HttpStatus.OK).json({
                success: true,
                data
            });
        }
        catch (error) {
            logger.error("ScheduleController.toggleItem error:", error);
            this._handleError(res, error, requestId);
        }
    };
    // DELETE TASK
    deleteItems = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            await this.scheduleService.deleteItem(req.user.userId, req.params.id);
            res.status(HttpStatus.OK).json({
                success: true,
                message: "Task deleted."
            });
        }
        catch (error) {
            logger.error("ScheduleController.deleteItems error:", error);
            this._handleError(res, error, requestId);
        }
    };
    // CENTRALIZED ERROR HANDLER
    _handleError(res, error, requestId) {
        if (error instanceof ZodError) {
            const message = error.issues[0]?.message || "Validation error.";
            res.status(HttpStatus.BAD_REQUEST).json({
                success: false,
                message,
                error: message,
                requestId
            });
            return;
        }
        if (error instanceof AppError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.message,
                requestId
            });
            return;
        }
        logger.error("Unexpected ScheduleController error:", error);
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: HttpResponse.SERVER_ERROR,
            error: HttpResponse.SERVER_ERROR,
            requestId
        });
    }
};
ScheduleController = __decorate([
    injectable(),
    __param(0, inject(TYPES.ScheduleSevice)),
    __metadata("design:paramtypes", [Object])
], ScheduleController);
export { ScheduleController };
//# sourceMappingURL=schedule.controller.js.map