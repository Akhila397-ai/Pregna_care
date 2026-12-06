import { Router } from "express";
import { container } from "../container/index.js";
import { TYPES } from "../container/types.js";
import type { IAiController } from "../controllers/ai/interface/IAi.controller.js";
import { isPremiumUser } from "../middleware/subscription.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { sendAiMessageSchema } from "../validators/ai.validator.js";
import { ROUTES } from "../constants/routes.js";

const router = Router();
const aiController = container.get<IAiController>(TYPES.AiController);

router.post(ROUTES.AI.CHAT, isPremiumUser, validateBody(sendAiMessageSchema), aiController.sendMessage);
router.get(ROUTES.AI.CHATS, isPremiumUser, aiController.getChats);
router.get(ROUTES.AI.CHAT_DETAIL, isPremiumUser, aiController.getChat);
router.delete(ROUTES.AI.CHAT_DETAIL, isPremiumUser, aiController.deleteChat);

export default router;