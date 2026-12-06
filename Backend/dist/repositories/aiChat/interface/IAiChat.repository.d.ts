import { IAiChatDocument, IAiMessage } from "../../../models/aiChat.model.js";
export interface CreateAiChatData {
    userId: string;
    title: string;
    messages: IAiMessage[];
}
export interface IAiChatRepository {
    create(data: CreateAiChatData): Promise<IAiChatDocument>;
    findByIdForUser(chatId: string, userId: string): Promise<IAiChatDocument | null>;
    listByUser(userid: string): Promise<IAiChatDocument[]>;
    appendMessages(chatId: string, userid: string, messages: IAiMessage[]): Promise<IAiChatDocument | null>;
    softDelete(chatId: string, userId: string): Promise<boolean>;
}
//# sourceMappingURL=IAiChat.repository.d.ts.map