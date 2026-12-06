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
import { inject, injectable } from "inversify";
import { TYPES } from "../../../container/types.js";
import { logger } from "../../../shared/logger/logger.js";
let PushSubscriptionController = class PushSubscriptionController {
    pushSubscriptionService;
    constructor(pushSubscriptionService) {
        this.pushSubscriptionService = pushSubscriptionService;
    }
    subscribe = async (req, res) => {
        try {
            const userId = req.user.userId;
            const subscription = req.body?.subscription;
            if (!subscription ||
                typeof subscription.endpoint !== "string" ||
                typeof subscription.keys?.p256dh !== "string" ||
                typeof subscription.keys?.auth !== "string") {
                res.status(400).json({
                    success: false,
                    message: "Invalid push subscription data.",
                });
                return;
            }
            await this.pushSubscriptionService.subscribe({
                userId,
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: subscription.keys.p256dh,
                    auth: subscription.keys.auth,
                },
                expirationTime: subscription.expirationTime ?? null,
                userAgent: req.get("user-agent") ?? undefined,
            });
            res.status(201).json({
                success: true,
                message: "Browser notifications enabled successfully.",
            });
        }
        catch (error) {
            logger.error("PushSubscriptionController.subscribe:", error);
            res.status(500).json({
                success: false,
                message: "Unable to save browser subscription.",
            });
        }
    };
    unsubscribe = async (req, res) => {
        try {
            const userId = req.user.userId;
            const { endpoint } = req.body ?? {};
            if (typeof endpoint !== "string" || !endpoint.trim()) {
                res.status(400).json({
                    success: false,
                    message: "A valid subscription endpoint is required.",
                });
                return;
            }
            await this.pushSubscriptionService.unsubscribe(userId, endpoint);
            res.status(200).json({
                success: true,
                message: "Browser notifications disabled successfully.",
            });
        }
        catch (error) {
            logger.error("PushSubscriptionController.unsubscribe:", error);
            res.status(500).json({
                success: false,
                message: "Unable to remove browser subscription.",
            });
        }
    };
    sendTestNotification = async (req, res) => {
        try {
            const userId = req.user.userId;
            await this.pushSubscriptionService.sendNotification(userId, {
                title: "PregnaCare Test Notification",
                body: "Congratulations! Your browser push notification is working.",
                url: "/dashboard/schedule",
            });
            res.status(200).json({
                success: true,
                message: "Test notification sent successfully.",
            });
        }
        catch (error) {
            logger.error("PushSubscriptionController.sendTestNotification:", error);
            res.status(500).json({
                success: false,
                message: error instanceof Error
                    ? error.message
                    : "Unable to send test notification.",
            });
        }
    };
};
PushSubscriptionController = __decorate([
    injectable(),
    __param(0, inject(TYPES.PushSubscriptionService)),
    __metadata("design:paramtypes", [Object])
], PushSubscriptionController);
export { PushSubscriptionController };
//# sourceMappingURL=pushSubscription.controller.js.map