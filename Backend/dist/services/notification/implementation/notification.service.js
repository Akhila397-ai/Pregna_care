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
import { injectable, inject, optional } from "inversify";
import { TYPES } from "../../../container/types.js";
import { logger } from "../../../shared/logger/logger.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { ForbiddenError, NotFoundError } from "../../../shared/errors/AppError.js";
const toNotificationDTO = (doc) => ({
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    url: doc.url,
    metadata: doc.metadata,
    isRead: Boolean(doc.isRead),
    readAt: doc.readAt ? doc.readAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
});
let NotificationService = class NotificationService {
    notificationRepository;
    pushSubscriptionService;
    userRepository;
    doctorRepository;
    constructor(notificationRepository, pushSubscriptionService, userRepository, doctorRepository) {
        this.notificationRepository = notificationRepository;
        this.pushSubscriptionService = pushSubscriptionService;
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
    }
    async _assertActiveRecipientAccess(userId) {
        if (!this.userRepository)
            return;
        const user = await this.userRepository.findById(userId);
        if (!user || user.isDeleted) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        if (user.isBlocked) {
            throw new ForbiddenError(HttpResponse.USER_BLOCKED);
        }
        if (user.role === "doctor" && this.doctorRepository) {
            const doctorApp = await this.doctorRepository.findApplicationByUserId(userId);
            if (!doctorApp ||
                doctorApp.application.isDeleted ||
                doctorApp.application.isBlocked ||
                doctorApp.application.status !== "approved") {
                throw new ForbiddenError(HttpResponse.USER_BLOCKED);
            }
        }
    }
    async notifyUser(input) {
        let savedDto = null;
        let pushDelivered = false;
        const targetUrl = input.url || "/dashboard/notifications";
        try {
            const saved = await this.notificationRepository.create({
                userId: input.userId,
                type: input.type,
                title: input.title,
                message: input.message,
                url: targetUrl,
                metadata: input.metadata,
            });
            savedDto = toNotificationDTO(saved);
        }
        catch (error) {
            logger.error("[NotificationService] Failed to persist in-app notification", {
                userId: input.userId,
                type: input.type,
                error: error instanceof Error ? error.message : String(error),
            });
        }
        let pushAllowedByUserPreference = true;
        if (this.userRepository) {
            try {
                const targetUser = await this.userRepository.findById(input.userId);
                if (targetUser && targetUser.pushNotificationsEnabled === false) {
                    pushAllowedByUserPreference = false;
                }
            }
            catch {
                // Fallback to attempting delivery if preference lookup fails transiently
            }
        }
        if (input.sendPush !== false &&
            pushAllowedByUserPreference &&
            this.pushSubscriptionService) {
            try {
                await this.pushSubscriptionService.sendNotification(input.userId, {
                    title: input.pushTitle || input.title,
                    body: input.pushBody || input.message,
                    url: targetUrl,
                });
                pushDelivered = true;
            }
            catch (pushError) {
                logger.warn("[NotificationService] Push delivery skipped or failed (non-blocking)", {
                    userId: input.userId,
                    reason: pushError instanceof Error ? pushError.message : String(pushError),
                });
            }
        }
        return { notification: savedDto, pushDelivered };
    }
    async getUserNotifications(userId) {
        await this._assertActiveRecipientAccess(userId);
        const docs = await this.notificationRepository.findByUser(userId, 40);
        const items = docs.map(toNotificationDTO);
        const unreadCount = items.filter((n) => !n.isRead).length;
        return { items, unreadCount };
    }
    async markAsRead(userId, notificationId) {
        await this._assertActiveRecipientAccess(userId);
        const updated = await this.notificationRepository.markAsRead(notificationId, userId);
        if (!updated) {
            throw new NotFoundError("Notification could not be found.");
        }
        return toNotificationDTO(updated);
    }
    async markAllAsRead(userId) {
        await this._assertActiveRecipientAccess(userId);
        const updatedCount = await this.notificationRepository.markAllAsRead(userId);
        return { updatedCount };
    }
    async getNotificationPreferences(userId) {
        if (!this.userRepository) {
            return { pushNotificationsEnabled: true };
        }
        await this._assertActiveRecipientAccess(userId);
        const user = await this.userRepository.findById(userId);
        if (!user || user.isDeleted) {
            throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
        }
        return {
            pushNotificationsEnabled: user.pushNotificationsEnabled !== false,
        };
    }
    async updateNotificationPreferences(userId, pushNotificationsEnabled) {
        if (!this.userRepository) {
            return { pushNotificationsEnabled };
        }
        await this._assertActiveRecipientAccess(userId);
        if (typeof this.userRepository.updatePushNotificationPreference === "function") {
            const updated = await this.userRepository.updatePushNotificationPreference(userId, pushNotificationsEnabled);
            if (!updated) {
                throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
            }
        }
        return { pushNotificationsEnabled };
    }
};
NotificationService = __decorate([
    injectable(),
    __param(0, inject(TYPES.NotificationRepository)),
    __param(1, inject(TYPES.PushSubscriptionService)),
    __param(1, optional()),
    __param(2, inject(TYPES.UserRepository)),
    __param(2, optional()),
    __param(3, inject(TYPES.DoctorRepository)),
    __param(3, optional()),
    __metadata("design:paramtypes", [Object, Object, Object, Object])
], NotificationService);
export { NotificationService };
//# sourceMappingURL=notification.service.js.map