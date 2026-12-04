
import { Router } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";

import type { IPushSubscriptionController } from "../controllers/pushSubscription/interface/IPushSubscription.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

const pushSubscriptionController =
  container.get<IPushSubscriptionController>(
    TYPES.PushSubscriptionController
  );

router.post(
  "/subscribe",
  authenticate,
  pushSubscriptionController.subscribe
);

router.delete(
  "/unsubscribe",
  authenticate,
  pushSubscriptionController.unsubscribe
);

router.post(
  "/test",
  authenticate,
  pushSubscriptionController.sendTestNotification
);

export default router;
