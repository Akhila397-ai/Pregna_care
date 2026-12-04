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
import { ZodError } from "zod";
import { TYPES } from '../../../container/types.js';
import { HttpStatus } from "../../../constants/status.constant.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { logger } from "../../../utils/logger.js";
import { AppError } from "../../../shared/errors/AppError.js";
let SubscriptionController = class SubscriptionController {
    subscriptionService;
    constructor(subscriptionService) {
        this.subscriptionService = subscriptionService;
    }
    getPlans = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.subscriptionService.getPlans();
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            logger.error("subscriptionController.getPlans error:", error);
            this._handleError(res, error, requestId);
        }
    };
    getMySubscription = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.subscriptionService.getMySubscription(req.user.userId);
            res.status(HttpStatus.OK).json({ success: true, data });
        }
        catch (error) {
            logger.error("subscriptionController.getMySubscription error:", error);
            this._handleError(res, error, requestId);
        }
    };
    createCheckout = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.subscriptionService.createCheckout(req.user.userId, req.body.planId);
            res.status(HttpStatus.CREATED).json({ success: true, data });
        }
        catch (error) {
            logger.error("suscriptionController.createCheckout error:", error);
            this._handleError(res, error, requestId);
        }
    };
    verifyPayment = async (req, res) => {
        const requestId = req.id || "N/A";
        try {
            const data = await this.subscriptionService.verifyPayment(req.user.userId, req.body);
            res.status(HttpStatus.OK).json({ success: true, message: "Your premium subscription is now active", data });
        }
        catch (error) {
            logger.error("subscriptionController.verifyPayment error:", error);
            this._handleError(res, error, requestId);
        }
    };
    _handleError(res, error, requestId) {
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
};
SubscriptionController = __decorate([
    injectable(),
    __param(0, inject(TYPES.SubscriptionService)),
    __metadata("design:paramtypes", [Object])
], SubscriptionController);
export { SubscriptionController };
//# sourceMappingURL=subscription.controller.js.map