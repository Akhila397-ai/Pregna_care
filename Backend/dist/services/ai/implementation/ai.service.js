var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import "reflect-metadata";
import { injectable, inject } from "inversify";
import { TYPES } from "../../../container/types.js";
import { env } from "../../../config/env.js";
import { HttpResponse } from "../../../constants/messages.constant.js";
import { NotFoundError, ValidationError } from "../../../shared/errors/AppError.js";
import { toAiChatDTO, toAiChatSummaryDTO, toAiMessageDto } from "../../../mapper/ai.mapper.js";
import { buildSystemPrompt, detectEmergency } from "../ai.prompt.js";
const MAX_MESSAGES_PER_CHAT = 100;
const buildTitle = (message) => message.length > 60 ? `${message.slice(0, 57).trimEnd()}...` : message;
let AiService = class AiService {
    chatRepository;
    userRepository;
    aiGateway;
    constructor(chatRepository, userRepository, aiGateway) {
        this.chatRepository = chatRepository;
        this.userRepository = userRepository;
        this.aiGateway = aiGateway;
    }
    async sendMessage(userId, input) {
        const { message, chatId } = input;
        let existing = null;
        if (chatId) {
            existing = await this.chatRepository.findByIdForUser(chatId, userId);
            if (!existing)
                throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);
            if (existing.messages.length >= MAX_MESSAGES_PER_CHAT) {
                throw new ValidationError("This conversation is full. Please start a new chat.");
            }
        }
        const user = await this.userRepository.findById(userId);
        const isEmergency = detectEmergency(message);
        const systemPrompt = buildSystemPrompt(user, isEmergency);
        const userMessage = { role: "user", content: message, createdAt: new Date() };
        const recent = (existing?.messages ?? []).slice(-env.AI_MAX_HISTORY);
        const history = [...recent, userMessage].map(({ role, content }) => ({ role, content }));
        while (history.length > 1 && history[0].role === "assistant")
            history.shift();
        // Call the model first, save after: a failed call leaves no orphan message.
        const replyText = await this.aiGateway.generateReply({ systemPrompt, history });
        const reply = { role: "assistant", content: replyText, createdAt: new Date() };
        const saved = existing
            ? await this.chatRepository.appendMessages(chatId, userId, [userMessage, reply])
            : await this.chatRepository.create({
                userId,
                title: buildTitle(message),
                messages: [userMessage, reply],
            });
        if (!saved)
            throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);
        return {
            chat: toAiChatSummaryDTO(saved),
            userMessage: toAiMessageDto(userMessage),
            reply: toAiMessageDto(reply),
            isEmergency,
        };
    }
    async getChats(userId) {
        const chats = await this.chatRepository.listByUser(userId);
        return chats.map(toAiChatSummaryDTO);
    }
    async getChat(userId, chatId) {
        const chat = await this.chatRepository.findByIdForUser(chatId, userId);
        if (!chat)
            throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);
        return toAiChatDTO(chat);
    }
    async deleteChat(userId, chatId) {
        const deleted = await this.chatRepository.softDelete(chatId, userId);
        if (!deleted)
            throw new NotFoundError(HttpResponse.AI_CHAT_NOT_FOUND);
    }
};
AiService = __decorate([
    injectable(),
    __param(0, inject(TYPES.AiChatRepository)),
    __param(1, inject(TYPES.UserRepository)),
    __param(2, inject(TYPES.AiGateway)),
    __metadata("design:paramtypes", [Object, Object, Object])
], AiService);
export { AiService };
//# sourceMappingURL=ai.service.js.map