import { IAiChatDocument, IAiMessage } from "../../../models/aiChat.model.js";
import { CreateAiChatData, IAiChatRepository } from "../interface/IAiChat.repository.js";
export declare class AiChatRepository implements IAiChatRepository {
    create(data: CreateAiChatData): Promise<IAiChatDocument>;
    findByIdForUser(chatId: string, userId: string): Promise<IAiChatDocument | null>;
    listByUser(userId: string): Promise<IAiChatDocument[]>;
    appendMessages(chatId: string, userid: string, messages: IAiMessage[]): Promise<IAiChatDocument | null>;
    softDelete(chatId: string, userId: string): Promise<boolean>;
}
//# sourceMappingURL=aiChat.repository.d.ts.map