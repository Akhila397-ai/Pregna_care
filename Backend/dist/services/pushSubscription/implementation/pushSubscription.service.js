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
import { injectable, inject } from "inversify";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const webpush = require("web-push");
import { TYPES } from "../../../container/types.js";
let PushSubscriptionService = class PushSubscriptionService {
    pushSubscriptionRepository;
    constructor(pushSubscriptionRepository) {
        this.pushSubscriptionRepository = pushSubscriptionRepository;
        const publicKey = process.env.VAPID_PUBLIC_KEY;
        const privateKey = process.env.VAPID_PRIVATE_KEY;
        const subject = process.env.VAPID_SUBJECT;
        if (!publicKey || !privateKey || !subject) {
            throw new Error("Missing VAPID environment variables.");
        }
        webpush.setVapidDetails(subject, publicKey, privateKey);
    }
    async subscribe(data) {
        if (!data.endpoint ||
            !data.keys?.p256dh ||
            !data.keys?.auth) {
            throw new Error("Invalid browser push subscription");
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
        const subscriptions = await this.getSubscriptions(userId);
        if (subscriptions.length === 0) {
            throw new Error("No push subscriptions found for this user.");
        }
        const notificationPayload = JSON.stringify({
            title: payload.title,
            body: payload.body,
            url: payload.url ?? "/",
        });
        const results = await Promise.allSettled(subscriptions.map(async (subscription) => {
            const pushSubscription = {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: subscription.keys.p256dh,
                    auth: subscription.keys.auth,
                },
            };
            try {
                await webpush.sendNotification(pushSubscription, notificationPayload);
            }
            catch (error) {
                const statusCode = typeof error === "object" &&
                    error !== null &&
                    "statusCode" in error
                    ? error.statusCode
                    : undefined;
                if (statusCode === 404 || statusCode === 410) {
                    await this.pushSubscriptionRepository.deleteByEndpoint(userId, subscription.endpoint);
                    return;
                }
                throw error;
            }
        }));
        const failed = results.filter((result) => result.status === "rejected");
        if (failed.length > 0) {
            console.error(`${failed.length} push notification(s) failed.`);
            throw new Error("One or more push notifications could not be delivered.");
        }
    }
};
PushSubscriptionService = __decorate([
    injectable(),
    __param(0, inject(TYPES.PushSubscriptionRepository)),
    __metadata("design:paramtypes", [Object])
], PushSubscriptionService);
export { PushSubscriptionService };
//# sourceMappingURL=pushSubscription.service.js.map