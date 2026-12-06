import axiosInstance from '@/shared/api/axiosInstance';
import type { AiChat, AiChatSummary, AiReply, SendAiMessagePayload } from '../types/ai.types';

export const aiApi = {
  sendMessage: async (payload: SendAiMessagePayload): Promise<AiReply> => {
    const res = await axiosInstance.post('/ai/chat', payload);
    return res.data.data;
  },

  getChats: async (): Promise<AiChatSummary[]> => {
    const res = await axiosInstance.get('/ai/chats');
    const data = res.data?.data;
    if (!Array.isArray(data)) {
      throw new Error('Unexpected response from /ai/chats');
    }
    return data;
  },

  getChat: async (chatId: string): Promise<AiChat> => {
    const res = await axiosInstance.get(`/ai/chats/${chatId}`);
    return res.data.data;
  },

  deleteChat: async (chatId: string): Promise<void> => {
    await axiosInstance.delete(`/ai/chats/${chatId}`);
  },
};