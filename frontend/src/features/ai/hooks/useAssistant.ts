import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  fetchAiChatsThunk,
  openAiChatThunk,
  sendAiMessageThunk,
  deleteAiChatThunk,
  startNewAiChat,
  clearAiError,
} from '../store/ai.slice';

export const useAiAssistant = () => {
  const dispatch = useAppDispatch();
  const { chats, activeChatId, messages, chatsLoading, chatLoading, sending, isEmergency, error } =
    useAppSelector((state) => state.ai);

  const loadChats = useCallback(() => dispatch(fetchAiChatsThunk()), [dispatch]);
  const openChat = useCallback((chatId: string) => dispatch(openAiChatThunk(chatId)), [dispatch]);
  const deleteChat = useCallback((chatId: string) => dispatch(deleteAiChatThunk(chatId)), [dispatch]);
  const newChat = useCallback(() => dispatch(startNewAiChat()), [dispatch]);
  const clearError = useCallback(() => dispatch(clearAiError()), [dispatch]);

  // Returns true on success so the UI can restore the input text on failure
  const send = useCallback(
    async (message: string): Promise<boolean> => {
      const result = await dispatch(
        sendAiMessageThunk({ message, chatId: activeChatId ?? undefined })
      );
      return sendAiMessageThunk.fulfilled.match(result);
    },
    [dispatch, activeChatId]
  );

  return {
    chats,
    activeChatId,
    messages,
    chatsLoading,
    chatLoading,
    sending,
    isEmergency,
    error,
    loadChats,
    openChat,
    deleteChat,
    newChat,
    clearError,
    send,
  };
};