
import { inject, injectable } from "inversify";
import type { Request, Response } from "express";

import { TYPES } from "../../../container/types.js";
import { logger } from "../../../shared/logger/logger.js";
import type { IPushSubscriptionService } from "../../../services/pushSubscription/interface/IPushSubscription.service.js";
import type { IPushSubscriptionController } from "../interface/IPushSubscription.controller.js";

@injectable()
export class PushSubscriptionController
  implements IPushSubscriptionController
{
  constructor(
    @inject(TYPES.PushSubscriptionService)
    private pushSubscriptionService: IPushSubscriptionService
  ) {}

  subscribe = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const subscription = req.body?.subscription;

      if (
        !subscription ||
        typeof subscription.endpoint !== "string" ||
        typeof subscription.keys?.p256dh !== "string" ||
        typeof subscription.keys?.auth !== "string"
      ) {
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
    } catch (error: unknown) {
      logger.error("PushSubscriptionController.subscribe:", error);

      res.status(500).json({
        success: false,
        message: "Unable to save browser subscription.",
      });
    }
  };

  unsubscribe = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.userId;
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
    } catch (error: unknown) {
      logger.error("PushSubscriptionController.unsubscribe:", error);

      res.status(500).json({
        success: false,
        message: "Unable to remove browser subscription.",
      });
    }
  };
  sendTestNotification = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!.userId;

    await this.pushSubscriptionService.sendNotification(
      userId,
      {
        title: "PregnaCare Test Notification",
        body: "Congratulations! Your browser push notification is working.",
        url: "/dashboard/schedule",
      }
    );

    res.status(200).json({
      success: true,
      message: "Test notification sent successfully.",
    });
  } catch (error: unknown) {
    logger.error(
      "PushSubscriptionController.sendTestNotification:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to send test notification.",
    });
  }
};
}
