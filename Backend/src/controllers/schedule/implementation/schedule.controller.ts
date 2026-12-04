
import "reflect-metadata";

import { inject, injectable } from "inversify";
import { Request, Response } from "express";
import { ZodError } from "zod";

import { TYPES } from "../../../container/types.js";

import type {
    IScheduleService
} from "../../../services/schedule/interface/ISchedule.service.js";

import type {
    IScheduleController
} from "../interface/ISchedule.controller.js";

import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";

import { logger } from "../../../utils/logger.js";
import { AppError } from "../../../shared/errors/AppError.js";

import {
    dateQuerySchema,
    dateRangeQuerySchema
} from "../../../validators/schedule.validator.js";


@injectable()
export class ScheduleController implements IScheduleController {

    constructor(
        @inject(TYPES.ScheduleSevice)
        private scheduleService: IScheduleService
    ) {}


    // GET TASKS FOR SELECTED DATE
    getItems = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const requestId = req.id || "N/A";

        try {
            const { date } = dateQuerySchema.parse(req.query);

            const data = await this.scheduleService.getItems(
                req.user!.userId,
                date
            );

            res.status(HttpStatus.OK).json({
                success: true,
                data
            });

        } catch (error: unknown) {

            logger.error("ScheduleController.getItems error:", error);

            this._handleError(res, error, requestId);
        }
    };


    // GET TASKS BETWEEN TWO DATES
    getItemsBetweenDates = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const requestId = req.id || "N/A";

        try {
            const { startDate, endDate } =
                dateRangeQuerySchema.parse(req.query);

            const data =
                await this.scheduleService.getItemsBetweenDates(
                    req.user!.userId,
                    startDate,
                    endDate
                );

            res.status(HttpStatus.OK).json({
                success: true,
                data
            });

        } catch (error: unknown) {

            logger.error(
                "ScheduleController.getItemsBetweenDates error:",
                error
            );

            this._handleError(res, error, requestId);
        }
    };


    // CREATE TASK
    createItems = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const requestId = req.id || "N/A";

        try {
            // req.body is already validated by validateBody middleware
            const data = await this.scheduleService.createItem(
                req.user!.userId,
                req.body
            );

            res.status(HttpStatus.CREATED).json({
                success: true,
                data
            });

        } catch (error: unknown) {

            logger.error(
                "ScheduleController.createItems error:",
                error
            );

            this._handleError(res, error, requestId);
        }
    };


    // UPDATE TASK
    updateItems = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const requestId = req.id || "N/A";

        try {
            // req.body is already validated by validateBody middleware
            const data = await this.scheduleService.updateItem(
                req.user!.userId,
                req.params.id as string,
                req.body
            );

            res.status(HttpStatus.OK).json({
                success: true,
                data
            });

        } catch (error: unknown) {

            logger.error(
                "ScheduleController.updateItems error:",
                error
            );

            this._handleError(res, error, requestId);
        }
    };


    // COMPLETE OR UNCOMPLETE TASK
    toggleItem = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const requestId = req.id || "N/A";

        try {
            const data = await this.scheduleService.toggleItem(
                req.user!.userId,
                req.params.id as string
            );

            res.status(HttpStatus.OK).json({
                success: true,
                data
            });

        } catch (error: unknown) {

            logger.error(
                "ScheduleController.toggleItem error:",
                error
            );

            this._handleError(res, error, requestId);
        }
    };


    // DELETE TASK
    deleteItems = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const requestId = req.id || "N/A";

        try {
            await this.scheduleService.deleteItem(
                req.user!.userId,
                req.params.id as string
            );

            res.status(HttpStatus.OK).json({
                success: true,
                message: "Task deleted."
            });

        } catch (error: unknown) {

            logger.error(
                "ScheduleController.deleteItems error:",
                error
            );

            this._handleError(res, error, requestId);
        }
    };


    // CENTRALIZED ERROR HANDLER
    private _handleError(
        res: Response,
        error: unknown,
        requestId: string
    ): void {

        if (error instanceof ZodError) {

            const message =
                error.issues[0]?.message || "Validation error.";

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
}
