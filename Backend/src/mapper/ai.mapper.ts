import { IAiChatDocument,IAiMessage } from "../models/aiChat.model.js";
import { AIChatDTO, AiChatSummaryDTO, AiMessageDto } from "../dtos/ai.dto.js";


export const toAiMessageDto = (m: IAiMessage): AiMessageDto => ({
    role: m.role,
    content: m.content,
    createdAt: new Date(m.createdAt).toISOString(),
});

export const toAiChatSummaryDTO = (c: IAiChatDocument): AiChatSummaryDTO => ({
  id: String(c._id),
  title: c.title,
  updatedAt: new Date(c.updatedAt).toISOString(),
});

export const toAiChatDTO = (c: IAiChatDocument): AIChatDTO => ({
  ...toAiChatSummaryDTO(c),
  messages: c.messages.map(toAiMessageDto),
});