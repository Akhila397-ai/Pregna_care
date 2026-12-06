import { AIChatDTO, AiChatSummaryDTO, AiReplyDto, SendAiMessageinput } from "../../../dtos/ai.dto.js";
export interface IAiService {
    sendMessage(userId: string, input: SendAiMessageinput): Promise<AiReplyDto>;
    getChats(userId: string): Promise<AiChatSummaryDTO[]>;
    getChat(userId: string, chatId: string): Promise<AIChatDTO>;
    deleteChat(userId: string, chatId: string): Promise<void>;
}
//# sourceMappingURL=IAi.service.d.ts.map