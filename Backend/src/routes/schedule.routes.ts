
import { Router } from "express";

import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";

import type {
    IScheduleController
} from "../controllers/schedule/interface/ISchedule.controller.js";

import { isPremiumUser } from "../middleware/subscription.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";

import { ROUTES } from "../constants/routes.js";

import {
    createScheduleItemSchema,
    updateScheduleItemSchema
} from "../validators/schedule.validator.js";
import { IPushSubscriptionController } from "../controllers/pushSubscription/interface/IPushSubscription.controller.js";


const router = Router();

const scheduleController =
    container.get<IScheduleController>(TYPES.ScheduleController);


const pushSubscriptionController =
  container.get<IPushSubscriptionController>(
    TYPES.PushSubscriptionController
  );

// GET TASKS FOR SELECTED DATE
router.get(
    ROUTES.SCHEDULE.LIST,
    isPremiumUser,
    scheduleController.getItems
);


// GET TASKS BETWEEN TWO DATES
router.get(
    ROUTES.SCHEDULE.RANGE,
    isPremiumUser,
    scheduleController.getItemsBetweenDates
);


// CREATE TASK
router.post(
    ROUTES.SCHEDULE.LIST,
    isPremiumUser,
    validateBody(createScheduleItemSchema),
    scheduleController.createItems
);


// COMPLETE OR UNCOMPLETE TASK
router.patch(
    ROUTES.SCHEDULE.TOGGLE,
    isPremiumUser,
    scheduleController.toggleItem
);


// UPDATE TASK
router.patch(
    ROUTES.SCHEDULE.ITEM,
    isPremiumUser,
    validateBody(updateScheduleItemSchema),
    scheduleController.updateItems
);


// SOFT DELETE TASK
router.delete(
    ROUTES.SCHEDULE.ITEM,
    isPremiumUser,
    scheduleController.deleteItems
);

router.post(
  ROUTES.SCHEDULE.PUSH_SUBSCRIBE,
  isPremiumUser,
  pushSubscriptionController.subscribe
);

router.delete(
  ROUTES.SCHEDULE.PUSH_UNSUBSCRIBE,
  isPremiumUser,
  pushSubscriptionController.unsubscribe
);



export default router;
