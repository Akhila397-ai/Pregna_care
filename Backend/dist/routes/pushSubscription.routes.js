import { Router } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import { authenticate } from "../middleware/auth.middleware.js";
const router = Router();
const pushSubscriptionController = container.get(TYPES.PushSubscriptionController);
router.post("/subscribe", authenticate, pushSubscriptionController.subscribe);
router.delete("/unsubscribe", authenticate, pushSubscriptionController.unsubscribe);
router.post("/test", authenticate, pushSubscriptionController.sendTestNotification);
export default router;
//# sourceMappingURL=pushSubscription.routes.js.map