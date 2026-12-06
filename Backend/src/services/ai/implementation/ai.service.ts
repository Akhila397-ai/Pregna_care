import "reflect-metadata";
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import { env } from "../../../config/env.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";
import type { IAiService } from "../interface/IAi.service.js";
import type { IAiGateway } from "../interface/IAiGateway.service.js";
import type { IAiChatRepository } from "../../../repositories/aiChat/interface/IAiChat.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import type { IAiChatDocument, IAiMessage } from "../../../models/aiChat.model.js";
import {
  AIChatDTO,
  AiChatSummaryDTO,
  AiReplyDto,
  SendAiMessageinput,
} from "../../../dtos/ai.dto.js";
import { toAiChatDTO, toAiChatSummaryDTO, toAiMessageDto } from "../../../mapper/ai.mapper.js";
import { buildSystemPrompt, detectEmergency } from "../ai.prompt.js";

const MAX_MESSAGES_PER_CHAT = 100;

const buildTitle = (message: string): string =>
  message.length > 60 ? `${message.slice(0, 57).trimEnd()}...` : message;

@injectable()
export class AiService implements IAiService {
  constructor(
    @inject(TYPES.AiChatRepository) private chatRepository: IAiChatRepository,
    @inject(TYPES.UserRepository) private userRepository: IUserRepository,
    @inject(TYPES.AiGateway) private aiGateway: IAiGateway
  ) {}

  async sendMessage(userId: string, input: SendAiMessageinput): Promise<AiReplyDto> {
    const { message, chatId } = input;

    let existing: IAiChatDocument | null = null;
    if (chatId) {
      existing = await this.chatRepository.findByIdForUser(chatId, userId);
      if (!existing) throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);
      if (existing.messages.length >= MAX_MESSAGES_PER_CHAT) {
        throw new ValidationError("This conversation is full. Please start a new chat.");
      }
    }

    const user = await this.userRepository.findById(userId);
    const isEmergency = detectEmergency(message);
    const systemPrompt = buildSystemPrompt(user, isEmergency);

    const userMessage: IAiMessage = { role: "user", content: message, createdAt: new Date() };

    const recent = (existing?.messages ?? []).slice(-env.AI_MAX_HISTORY);
    const history = [...recent, userMessage].map(({ role, content }) => ({ role, content }));
    while (history.length > 1 && history[0].role === "assistant") history.shift();

    // Call the model first, save after: a failed call leaves no orphan message.
    const replyText = await this.aiGateway.generateReply({ systemPrompt, history });
    const reply: IAiMessage = { role: "assistant", content: replyText, createdAt: new Date() };

    const saved = existing
      ? await this.chatRepository.appendMessages(chatId!, userId, [userMessage, reply])
      : await this.chatRepository.create({
          userId,
          title: buildTitle(message),
          messages: [userMessage, reply],
        });

    if (!saved) throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);

    return {
      chat: toAiChatSummaryDTO(saved),
      userMessage: toAiMessageDto(userMessage),
      reply: toAiMessageDto(reply),
      isEmergency,
    };
  }

  async getChats(userId: string): Promise<AiChatSummaryDTO[]> {
    const chats = await this.chatRepository.listByUser(userId);
    return chats.map(toAiChatSummaryDTO);
  }

  async getChat(userId: string, chatId: string): Promise<AIChatDTO> {
    const chat = await this.chatRepository.findByIdForUser(chatId, userId);
    if (!chat) throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);
    return toAiChatDTO(chat);
  }

  async deleteChat(userId: string, chatId: string): Promise<void> {
    const deleted = await this.chatRepository.softDelete(chatId, userId);
    if (!deleted) throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);
  }
}