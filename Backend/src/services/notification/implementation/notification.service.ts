import "reflect-metadata";
import { injectable, inject, optional } from "inversify";
import { TYPES } from "../../../container/types.js";
import { logger } from "../../../shared/logger/logger.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { ForbiddenError, NotFoundError } from "../../../shared/errors/AppError.js";
import type { INotificationDocument } from "../../../models/notification.model.js";
import type { INotificationRepository } from "../../../repositories/notification/interface/INotification.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IDoctorRepository } from "../../../repositories/doctor/interface/IDoctor.repository.js";
import type { IPushSubscriptionService } from "../../pushSubscription/interface/IPushSubscription.service.js";
import type {
  CreateNotificationInput,
  NotificationDTO,
} from "../../../dtos/notification.dto.js";
import type {
  INotificationService,
  NotificationPreferencesDTO,
  NotifyUserResult,
} from "../interface/INotification.service.js";

const toNotificationDTO = (doc: INotificationDocument): NotificationDTO => ({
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

@injectable()
export class NotificationService implements INotificationService {
  constructor(
    @inject(TYPES.NotificationRepository)
    private notificationRepository: INotificationRepository,

    @inject(TYPES.PushSubscriptionService)
    @optional()
    private pushSubscriptionService?: IPushSubscriptionService,

    @inject(TYPES.UserRepository)
    @optional()
    private userRepository?: IUserRepository,

    @inject(TYPES.DoctorRepository)
    @optional()
    private doctorRepository?: IDoctorRepository
  ) {}

  private async _assertActiveRecipientAccess(userId: string): Promise<void> {
    if (!this.userRepository) return;
    const user = await this.userRepository.findById(userId);
    if (!user || user.isDeleted) {
      throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
    }
    if (user.isBlocked) {
      throw new ForbiddenError(HttpResponse.USER_BLOCKED);
    }

    if (user.role === "doctor" && this.doctorRepository) {
      const doctorApp = await this.doctorRepository.findApplicationByUserId(userId);
      if (
        !doctorApp ||
        doctorApp.application.isDeleted ||
        doctorApp.application.isBlocked ||
        doctorApp.application.status !== "approved"
      ) {
        throw new ForbiddenError(HttpResponse.USER_BLOCKED);
      }
    }
  }

  async notifyUser(
    input: CreateNotificationInput
  ): Promise<NotifyUserResult> {
    let savedDto: NotificationDTO | null = null;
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
    } catch (error: unknown) {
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
      } catch {
        // Fallback to attempting delivery if preference lookup fails transiently
      }
    }

    if (
      input.sendPush !== false &&
      pushAllowedByUserPreference &&
      this.pushSubscriptionService
    ) {
      try {
        await this.pushSubscriptionService.sendNotification(input.userId, {
          title: input.pushTitle || input.title,
          body: input.pushBody || input.message,
          url: targetUrl,
        });
        pushDelivered = true;
      } catch (pushError: unknown) {
        logger.warn(
          "[NotificationService] Push delivery skipped or failed (non-blocking)",
          {
            userId: input.userId,
            reason:
              pushError instanceof Error ? pushError.message : String(pushError),
          }
        );
      }
    }

    return { notification: savedDto, pushDelivered };
  }

  async getUserNotifications(userId: string): Promise<{
    items: NotificationDTO[];
    unreadCount: number;
  }> {
    await this._assertActiveRecipientAccess(userId);
    const docs = await this.notificationRepository.findByUser(userId, 40);
    const items = docs.map(toNotificationDTO);
    const unreadCount = items.filter((n) => !n.isRead).length;
    return { items, unreadCount };
  }

  async markAsRead(
    userId: string,
    notificationId: string
  ): Promise<NotificationDTO> {
    await this._assertActiveRecipientAccess(userId);
    const updated = await this.notificationRepository.markAsRead(
      notificationId,
      userId
    );
    if (!updated) {
      throw new NotFoundError("Notification could not be found.");
    }
    return toNotificationDTO(updated);
  }

  async markAllAsRead(userId: string): Promise<{ updatedCount: number }> {
    await this._assertActiveRecipientAccess(userId);
    const updatedCount = await this.notificationRepository.markAllAsRead(userId);
    return { updatedCount };
  }

  async getNotificationPreferences(
    userId: string
  ): Promise<NotificationPreferencesDTO> {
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

  async updateNotificationPreferences(
    userId: string,
    pushNotificationsEnabled: boolean
  ): Promise<NotificationPreferencesDTO> {
    if (!this.userRepository) {
      return { pushNotificationsEnabled };
    }
    await this._assertActiveRecipientAccess(userId);
    if (typeof this.userRepository.updatePushNotificationPreference === "function") {
      const updated = await this.userRepository.updatePushNotificationPreference(
        userId,
        pushNotificationsEnabled
      );
      if (!updated) {
        throw new NotFoundError(HttpResponse.USER_NOT_FOUND);
      }
    }
    return { pushNotificationsEnabled };
  }
}
