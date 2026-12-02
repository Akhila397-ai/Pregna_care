import { Router } from "express";
import { container } from "../container/index.js";
import {TYPES} from '../container/types.js';
import { IScheduleController } from "../controllers/schedule/interface/ISchedule.controller.js";
import { isPremiumUser } from "../middleware/subscription.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { ROUTES } from "../constants/routes.js";
import { createScheduleItemSchema, updateScheduleItemSchema } from "../validators/schedule.validator.js";

const router = Router();

const scheduleController = container.get<IScheduleController>(TYPES.ScheduleController);

router.get(ROUTES.SCHEDULE.LIST, isPremiumUser, scheduleController.getItems);
router.post(ROUTES.SCHEDULE.LIST, isPremiumUser, validateBody(createScheduleItemSchema), scheduleController.createItems);
router.patch(ROUTES.SCHEDULE.TOGGLE, isPremiumUser, scheduleController.toggleItem);
router.patch(ROUTES.SCHEDULE.ITEM, isPremiumUser, validateBody(updateScheduleItemSchema), scheduleController.updateItems);
router.delete(ROUTES.SCHEDULE.ITEM, isPremiumUser, scheduleController.deleteItems);


export default router;