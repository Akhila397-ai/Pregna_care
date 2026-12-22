
import { injectable, inject, optional } from "inversify";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const webpush = require("web-push") as typeof import("web-push");

import { TYPES } from "../../../container/types.js";
import { env } from "../../../config/env.js";
import { logger } from "../../../shared/logger/logger.js";

import type {
  IPushSubscriptionRepository,
  SavePushSubscriptionData,
} from "../../../repositories/pushSubscription/interface/IPushSubscription.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IDoctorRepository } from "../../../repositories/doctor/interface/IDoctor.repository.js";

import type {
  IPushSubscriptionService,
  PushDeliveryResult,
  PushNotificationPayload,
} from "../interface/IPushSubscription.service.js";

import type {
  IPushSubscriptionDocument,
} from "../../../models/pushSubscription.model.js";

type WebPushSubscriptionInput = Parameters<typeof webpush.sendNotification>[0];

const getErrorStatusCode = (error: unknown): number | undefined => {
  if (typeof error === "object" && error !== null && "statusCode" in error) {
    const code = (error as { statusCode?: unknown }).statusCode;
    return typeof code === "number" ? code : undefined;
  }
  return undefined;
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Unknown web-push delivery error";
};

@injectable()
export class PushSubscriptionService
  implements IPushSubscriptionService
{
  private vapidConfigured = false;

  constructor(
    @inject(TYPES.PushSubscriptionRepository)
    private pushSubscriptionRepository: IPushSubscriptionRepository,

    @inject(TYPES.UserRepository)
    @optional()
    private userRepository?: IUserRepository,

    @inject(TYPES.DoctorRepository)
    @optional()
    private doctorRepository?: IDoctorRepository
  ) {
    const configured = this.tryConfigureVapid();
    if (!configured && env.NODE_ENV === "production") {
      throw new Error("Missing VAPID environment variables.");
    }
    if (!configured) {
      logger.warn(
        "[PushSubscriptionService] VAPID environment variables are not configured; push delivery is disabled until configured."
      );
    }
  }

  private tryConfigureVapid(): boolean {
    if (this.vapidConfigured) return true;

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

  protected ensureVapidConfigured(): void {
    if (!this.tryConfigureVapid()) {
      throw new Error("Missing VAPID environment variables.");
    }
  }

  protected async sendWebPushNotification(
    subscription: WebPushSubscriptionInput,
    payload: string
  ): Promise<void> {
    await webpush.sendNotification(subscription, payload);
  }

  async subscribe(data: SavePushSubscriptionData): Promise<void> {
    if (
      !data.endpoint ||
      !data.keys?.p256dh ||
      !data.keys?.auth
    ) {
      throw new Error("Invalid browser push subscription");
    }

    if (this.userRepository) {
      const user = await this.userRepository.findById(data.userId);
      if (!user || user.isDeleted || user.isBlocked) {
        throw new Error("Blocked or deleted accounts cannot register push subscriptions.");
      }
      if (user.role === "doctor" && this.doctorRepository) {
        const docApp = await this.doctorRepository.findApplicationByUserId(data.userId);
        if (
          !docApp ||
          docApp.application.isDeleted ||
          docApp.application.isBlocked ||
          docApp.application.status !== "approved"
        ) {
          throw new Error("Only active verified doctors can register push subscriptions.");
        }
      }
    }

    await this.pushSubscriptionRepository.save(data);
  }

  async getSubscriptions(
    userId: string
  ): Promise<IPushSubscriptionDocument[]> {
    return this.pushSubscriptionRepository.findByUserId(userId);
  }

  async unsubscribe(
    userId: string,
    endpoint: string
  ): Promise<void> {
    if (!endpoint) {
      throw new Error("Subscription endpoint is required");
    }

    await this.pushSubscriptionRepository.deleteByEndpoint(
      userId,
      endpoint
    );
  }

  async sendNotification(
    userId: string,
    payload: PushNotificationPayload
  ): Promise<PushDeliveryResult> {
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
    const errors: string[] = [];

    await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        const pushSubscription: WebPushSubscriptionInput = {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
          },
        };

        try {
          await this.sendWebPushNotification(
            pushSubscription,
            notificationPayload
          );
          deliveredCount += 1;
        } catch (error: unknown) {
          const statusCode = getErrorStatusCode(error);

          if (statusCode === 404 || statusCode === 410) {
            await this.pushSubscriptionRepository.deleteByEndpoint(
              userId,
              subscription.endpoint
            );
            expiredRemovedCount += 1;
            logger.warn(
              "[PushSubscriptionService] Removed expired push subscription",
              { userId, statusCode }
            );
            return;
          }

          failedCount += 1;
          const message = statusCode
            ? `HTTP ${statusCode}: ${getErrorMessage(error)}`
            : getErrorMessage(error);
          errors.push(message);
          logger.error(
            "[PushSubscriptionService] Push notification delivery failed for subscription",
            { userId, statusCode, error: message }
          );
        }
      })
    );

    if (deliveredCount === 0) {
      if (expiredRemovedCount === subscriptions.length) {
        throw new Error(
          "All push subscriptions for this user expired and were removed."
        );
      }

      throw new Error(
        errors[0] || "One or more push notifications could not be delivered."
      );
    }

    return {
      totalSubscriptions: subscriptions.length,
      deliveredCount,
      expiredRemovedCount,
      failedCount,
      errors,
    };
  }
}
