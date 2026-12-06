import "reflect-metadata";
import type { IAiService } from "../interface/IAi.service.js";
import type { IAiGateway } from "../interface/IAiGateway.service.js";
import type { IAiChatRepository } from "../../../repositories/aiChat/interface/IAiChat.repository.js";
import type { IUserRepository } from "../../../repositories/auth/interface/IUser.repository.js";
import { AIChatDTO, AiChatSummaryDTO, AiReplyDto, SendAiMessageinput } from "../../../dtos/ai.dto.js";
export declare class AiService implements IAiService {
    private chatRepository;
    private userRepository;
    private aiGateway;
    constructor(chatRepository: IAiChatRepository, userRepository: IUserRepository, aiGateway: IAiGateway);
    sendMessage(userId: string, input: SendAiMessageinput): Promise<AiReplyDto>;
    getChats(userId: string): Promise<AiChatSummaryDTO[]>;
    getChat(userId: string, chatId: string): Promise<AIChatDTO>;
    deleteChat(userId: string, chatId: string): Promise<void>;
}
//# sourceMappingURL=ai.service.d.ts.map