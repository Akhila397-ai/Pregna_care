export interface SendAiMessageinput {
    message: string;
    chatId?: string;
}
export interface AiMessageDto {
    role: 'user' | 'assistant';
    content: string;
    createdAt: string;
}
export interface AiChatSummaryDTO {
    id: string;
    title: string;
    updatedAt: string;
}
export interface AIChatDTO extends AiChatSummaryDTO {
    messages: AiMessageDto[];
}
export interface AiReplyDto {
    chat: AiChatSummaryDTO;
    userMessage: AiMessageDto;
    reply: AiMessageDto;
    isEmergency: boolean;
}
//# sourceMappingURL=ai.dto.d.ts.map