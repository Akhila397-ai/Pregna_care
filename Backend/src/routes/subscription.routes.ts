import { Router } from "express";
import { container } from "../container/index.js";
import {TYPES}  from "../container/types.js"
import { ISubscriptionController } from "../controllers/subscription/interface/ISubscription.controller.js";
import { isUser } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { ROUTES } from "../constants/routes.js";
import { checkoutSchema, verifyPaymentSchema } from "../validators/subscription.validator.js";


const router = Router();

const subscriptionController = container.get<ISubscriptionController>(TYPES.SubscriptionController);

router.get(ROUTES.SUBSCRIPTION.PLANS, isUser, subscriptionController.getPlans);
router.get(ROUTES.SUBSCRIPTION.ME, isUser, subscriptionController.getMySubscription);
router.post(
    ROUTES.SUBSCRIPTION.CHECKOUT,
    isUser,
    validateBody(checkoutSchema),
    subscriptionController.createCheckout
);
router.post(
    ROUTES.SUBSCRIPTION.VERIFY,
    isUser,
    validateBody(verifyPaymentSchema),
    subscriptionController.verifyPayment
);

export default router;
