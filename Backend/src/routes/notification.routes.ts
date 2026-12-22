import { Router } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { ROUTES } from "../constants/routes.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { notificationPreferencesSchema } from "../validators/notification.validator.js";
import type { INotificationController } from "../controllers/notification/interface/INotification.controller.js";

const router = Router();
const notificationController = container.get<INotificationController>(
  TYPES.NotificationController
);

// Core persisted healthcare notifications — free for all authenticated users (never subscription-gated)
router.get(
  ROUTES.NOTIFICATIONS.PREFERENCES,
  authenticate,
  notificationController.getPreferences
);

router.patch(
  ROUTES.NOTIFICATIONS.PREFERENCES,
  authenticate,
  validateBody(notificationPreferencesSchema),
  notificationController.updatePreferences
);

router.get(
  ROUTES.NOTIFICATIONS.LIST,
  authenticate,
  notificationController.getMyNotifications
);

router.patch(
  ROUTES.NOTIFICATIONS.READ_ALL,
  authenticate,
  notificationController.markAllAsRead
);

router.patch(
  ROUTES.NOTIFICATIONS.READ_ONE,
  authenticate,
  notificationController.markAsRead
);

export default router;
