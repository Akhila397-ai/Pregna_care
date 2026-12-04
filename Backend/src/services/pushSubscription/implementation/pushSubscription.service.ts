
import { injectable, inject } from "inversify";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const webpush = require("web-push") as typeof import("web-push");

import { TYPES } from "../../../container/types.js";

import type {
  IPushSubscriptionRepository,
  SavePushSubscriptionData,
} from "../../../repositories/pushSubscription/interface/IPushSubscription.repository.js";

import type {
  IPushSubscriptionService,
  PushNotificationPayload,
} from "../interface/IPushSubscription.service.js";

import type {
  IPushSubscriptionDocument,
} from "../../../models/pushSubscription.model.js";

@injectable()
export class PushSubscriptionService
  implements IPushSubscriptionService
{
  constructor(
    @inject(TYPES.PushSubscriptionRepository)
    private pushSubscriptionRepository: IPushSubscriptionRepository
  ) {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT;

    if (!publicKey || !privateKey || !subject) {
      throw new Error("Missing VAPID environment variables.");
    }

    webpush.setVapidDetails(
      subject,
      publicKey,
      privateKey
    );
  }

  async subscribe(data: SavePushSubscriptionData): Promise<void> {
    if (
      !data.endpoint ||
      !data.keys?.p256dh ||
      !data.keys?.auth
    ) {
      throw new Error("Invalid browser push subscription");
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
  ): Promise<void> {
    const subscriptions =
      await this.getSubscriptions(userId);

    if (subscriptions.length === 0) {
      throw new Error("No push subscriptions found for this user.");
    }

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url ?? "/",
    });

    const results = await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        const pushSubscription = {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
          },
        };

        try {
          await webpush.sendNotification(
            pushSubscription as Parameters<
              typeof webpush.sendNotification
            >[0],
            notificationPayload
          );
        } catch (error: unknown) {
          const statusCode =
            typeof error === "object" &&
            error !== null &&
            "statusCode" in error
              ? (error as { statusCode?: number }).statusCode
              : undefined;

          if (statusCode === 404 || statusCode === 410) {
            await this.pushSubscriptionRepository.deleteByEndpoint(
              userId,
              subscription.endpoint
            );

            return;
          }

          throw error;
        }
      })
    );

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    if (failed.length > 0) {
      console.error(
        `${failed.length} push notification(s) failed.`
      );

      throw new Error(
        "One or more push notifications could not be delivered."
      );
    }
  }
}
