export interface AiChatTurn {
    role: 'user' | 'assistant';
    content: string;
}
export interface GenerateReplyInput {
    systemPrompt: string;
    history: AiChatTurn[];
}
export interface IAiGateway {
    generateReply(input: GenerateReplyInput): Promise<string>;
}
//# sourceMappingURL=IAiGateway.service.d.ts.map