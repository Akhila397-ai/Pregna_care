export type AiRole = 'user' | 'assistant';

export const AI_CHAT_NOT_FOUND = 'This conversation could not be found.';

export interface AiMessage {
  role: AiRole;
  content: string;
  createdAt: string;
}

export interface AiChatSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export interface AiChat extends AiChatSummary {
  messages: AiMessage[];
}

export interface SendAiMessagePayload {
  message: string;
  chatId?: string;
}

export interface AiReply {
  chat: AiChatSummary;
  userMessage: AiMessage;
  reply: AiMessage;
  isEmergency: boolean;
}