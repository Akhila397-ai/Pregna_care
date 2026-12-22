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
import { injectable, inject, optional } from "inversify";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const webpush = require("web-push");
import { TYPES } from "../../../container/types.js";
import { env } from "../../../config/env.js";
import { logger } from "../../../shared/logger/logger.js";
const getErrorStatusCode = (error) => {
    if (typeof error === "object" && error !== null && "statusCode" in error) {
        const code = error.statusCode;
        return typeof code === "number" ? code : undefined;
    }
    return undefined;
};
const getErrorMessage = (error) => {
    if (error instanceof Error)
        return error.message;
    if (typeof error === "string")
        return error;
    return "Unknown web-push delivery error";
};
let PushSubscriptionService = class PushSubscriptionService {
    pushSubscriptionRepository;
    userRepository;
    doctorRepository;
    vapidConfigured = false;
    constructor(pushSubscriptionRepository, userRepository, doctorRepository) {
        this.pushSubscriptionRepository = pushSubscriptionRepository;
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
        const configured = this.tryConfigureVapid();
        if (!configured && env.NODE_ENV === "production") {
            throw new Error("Missing VAPID environment variables.");
        }
        if (!configured) {
            logger.warn("[PushSubscriptionService] VAPID environment variables are not configured; push delivery is disabled until configured.");
        }
    }
    tryConfigureVapid() {
        if (this.vapidConfigured)
            return true;
        const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() || env.VAPID_PUBLIC_KEY;
        const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || env.VAPID_PRIVATE_KEY;
        const subject = process.env.VAPID_SUBJECT?.trim() || env.VAPID_SUBJECT;
        if (!publicKey || !privateKey || !subject) {
            return false;
        }
        webpush.setVapidDetails(subject, publicKey, privateKey);
        this.vapidConfigured = true;
        return true;
    }
    ensureVapidConfigured() {
        if (!this.tryConfigureVapid()) {
            throw new Error("Missing VAPID environment variables.");
        }
    }
    async sendWebPushNotification(subscription, payload) {
        await webpush.sendNotification(subscription, payload);
    }
    async subscribe(data) {
        if (!data.endpoint ||
            !data.keys?.p256dh ||
            !data.keys?.auth) {
            throw new Error("Invalid browser push subscription");
        }
        if (this.userRepository) {
            const user = await this.userRepository.findById(data.userId);
            if (!user || user.isDeleted || user.isBlocked) {
                throw new Error("Blocked or deleted accounts cannot register push subscriptions.");
            }
            if (user.role === "doctor" && this.doctorRepository) {
                const docApp = await this.doctorRepository.findApplicationByUserId(data.userId);
                if (!docApp ||
                    docApp.application.isDeleted ||
                    docApp.application.isBlocked ||
                    docApp.application.status !== "approved") {
                    throw new Error("Only active verified doctors can register push subscriptions.");
                }
            }
        }
        await this.pushSubscriptionRepository.save(data);
    }
    async getSubscriptions(userId) {
        return this.pushSubscriptionRepository.findByUserId(userId);
    }
    async unsubscribe(userId, endpoint) {
        if (!endpoint) {
            throw new Error("Subscription endpoint is required");
        }
        await this.pushSubscriptionRepository.deleteByEndpoint(userId, endpoint);
    }
    async sendNotification(userId, payload) {
        this.ensureVapidConfigured();
        if (this.userRepository) {
            const targetUser = await this.userRepository.findById(userId);
            if (!targetUser || targetUser.isDeleted || targetUser.isBlocked) {
                throw new Error("Push notifications are blocked for this account.");
            }
            if (targetUser.pushNotificationsEnabled === false) {
                throw new Error("Push notifications are disabled in user preferences.");
            }
        }
        const subscriptions = await this.getSubscriptions(userId);
        if (subscriptions.length === 0) {
            throw new Error("No push subscriptions found for this user.");
        }
        const notificationPayload = JSON.stringify({
            title: payload.title,
            body: payload.body,
            url: payload.url ?? "/",
        });
        let deliveredCount = 0;
        let expiredRemovedCount = 0;
        let failedCount = 0;
        const errors = [];
        await Promise.allSettled(subscriptions.map(async (subscription) => {
            const pushSubscription = {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: subscription.keys.p256dh,
                    auth: subscription.keys.auth,
                },
            };
            try {
                await this.sendWebPushNotification(pushSubscription, notificationPayload);
                deliveredCount += 1;
            }
            catch (error) {
                const statusCode = getErrorStatusCode(error);
                if (statusCode === 404 || statusCode === 410) {
                    await this.pushSubscriptionRepository.deleteByEndpoint(userId, subscription.endpoint);
                    expiredRemovedCount += 1;
                    logger.warn("[PushSubscriptionService] Removed expired push subscription", { userId, statusCode });
                    return;
                }
                failedCount += 1;
                const message = statusCode
                    ? `HTTP ${statusCode}: ${getErrorMessage(error)}`
                    : getErrorMessage(error);
                errors.push(message);
                logger.error("[PushSubscriptionService] Push notification delivery failed for subscription", { userId, statusCode, error: message });
            }
        }));
        if (deliveredCount === 0) {
            if (expiredRemovedCount === subscriptions.length) {
                throw new Error("All push subscriptions for this user expired and were removed.");
            }
            throw new Error(errors[0] || "One or more push notifications could not be delivered.");
        }
        return {
            totalSubscriptions: subscriptions.length,
            deliveredCount,
            expiredRemovedCount,
            failedCount,
            errors,
        };
    }
};
PushSubscriptionService = __decorate([
    injectable(),
    __param(0, inject(TYPES.PushSubscriptionRepository)),
    __param(1, inject(TYPES.UserRepository)),
    __param(1, optional()),
    __param(2, inject(TYPES.DoctorRepository)),
    __param(2, optional()),
    __metadata("design:paramtypes", [Object, Object, Object])
], PushSubscriptionService);
export { PushSubscriptionService };
//# sourceMappingURL=pushSubscription.service.js.map