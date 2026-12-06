import z from "zod";
import { HttpResponse } from "../constants/messages.constant.js";
export const sendAiMessageSchema = z.object({
    message: z
        .string()
        .trim()
        .min(1, HttpResponse.AI_MESSAGE_REQUIRED)
        .max(1000, HttpResponse.AI_MESSAGE_TOO_LONG),
    chatId: z
        .string()
        .trim()
        .regex(/^[a-f\d]{24}$/i, "Invalid conversation.")
        .optional(),
});
//# sourceMappingURL=ai.validator.js.map