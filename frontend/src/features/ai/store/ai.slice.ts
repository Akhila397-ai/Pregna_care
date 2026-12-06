import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { aiApi } from '../api/ai.api';
import { logout } from '@/app/store/slices/auth.slice';
import type { AppAxiosError } from '@/shared/api/axiosInstance';
import { AI_CHAT_NOT_FOUND } from '../types/ai.types';
import type {
  AiChat,
  AiChatSummary,
  AiMessage,
  AiReply,
  SendAiMessagePayload,
} from '../types/ai.types';

interface AiState {
  chats: AiChatSummary[];
  activeChatId: string | null;
  messages: AiMessage[];
  chatsLoading: boolean;
  chatLoading: boolean;
  sending: boolean;
  isEmergency: boolean;
  error: string | null;
}

const initialState: AiState = {
  chats: [],
  activeChatId: null,
  messages: [],
  chatsLoading: false,
  chatLoading: false,
  sending: false,
  isEmergency: false,
  error: null,
};

const errorMessage = (error: unknown, fallback: string): string =>
  (error as AppAxiosError).userFriendlyMessage || fallback;

// Thunks

export const fetchAiChatsThunk = createAsyncThunk<AiChatSummary[], void, { rejectValue: string }>(
  'ai/fetchChats',
  async (_, { rejectWithValue }) => {
    try {
      return await aiApi.getChats();
    } catch (error: unknown) {
      return rejectWithValue(errorMessage(error, 'Failed to load your conversations.'));
    }
  }
);

export const openAiChatThunk = createAsyncThunk<AiChat, string, { rejectValue: string }>(
  'ai/openChat',
  async (chatId, { rejectWithValue }) => {
    try {
      return await aiApi.getChat(chatId);
    } catch (error: unknown) {
      return rejectWithValue(errorMessage(error, 'Failed to open this conversation.'));
    }
  }
);

export const sendAiMessageThunk = createAsyncThunk<
  AiReply,
  SendAiMessagePayload,
  { rejectValue: string }
>('ai/sendMessage', async (payload, { rejectWithValue }) => {
  try {
    return await aiApi.sendMessage(payload);
  } catch (error: unknown) {
    return rejectWithValue(errorMessage(error, 'The assistant is unavailable right now.'));
  }
});

export const deleteAiChatThunk = createAsyncThunk<string, string, { rejectValue: string }>(
  'ai/deleteChat',
  async (chatId, { rejectWithValue }) => {
    try {
      await aiApi.deleteChat(chatId);
      return chatId;
    } catch (error: unknown) {
      return rejectWithValue(errorMessage(error, 'Failed to delete this conversation.'));
    }
  }
);

// Slice

const aiSlice = createSlice({
  name: 'ai',
  initialState,
  reducers: {
    startNewAiChat: (state) => {
      state.activeChatId = null;
      state.messages = [];
      state.isEmergency = false;
      state.error = null;
    },
    clearAiError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Reset everything on logout / session expiry
      .addCase(logout, () => initialState)

      .addCase(fetchAiChatsThunk.pending, (state) => {
        state.chatsLoading = true;
      })
      .addCase(fetchAiChatsThunk.fulfilled, (state, action) => {
        state.chatsLoading = false;
        state.chats = action.payload;
      })
      .addCase(fetchAiChatsThunk.rejected, (state, action) => {
        state.chatsLoading = false;
        state.error = action.payload ?? 'Failed to load your conversations.';
      })

      .addCase(openAiChatThunk.pending, (state) => {
        state.chatLoading = true;
        state.error = null;
        state.isEmergency = false;
      })
      .addCase(openAiChatThunk.fulfilled, (state, action) => {
        state.chatLoading = false;
        state.activeChatId = action.payload.id;
        state.messages = action.payload.messages;
      })
            .addCase(openAiChatThunk.rejected, (state, action) => {
        state.chatLoading = false;
        state.error = action.payload ?? 'Failed to open this conversation.';
        if (action.payload === AI_CHAT_NOT_FOUND) {
          state.chats = state.chats.filter((chat) => chat.id !== action.meta.arg);
          if (state.activeChatId === action.meta.arg) {
            state.activeChatId = null;
            state.messages = [];
          }
        }
      })

      // Optimistic: show the user's message immediately
      .addCase(sendAiMessageThunk.pending, (state, action) => {
        state.sending = true;
        state.error = null;
        state.isEmergency = false;
        state.messages.push({
          role: 'user',
          content: action.meta.arg.message,
          createdAt: new Date().toISOString(),
        });
      })
      .addCase(sendAiMessageThunk.fulfilled, (state, action) => {
        state.sending = false;
        // Replace the optimistic message with the saved one, then add the reply
        state.messages[state.messages.length - 1] = action.payload.userMessage;
        state.messages.push(action.payload.reply);
        state.activeChatId = action.payload.chat.id;
        state.isEmergency = action.payload.isEmergency;
        state.chats = [
          action.payload.chat,
          ...state.chats.filter((chat) => chat.id !== action.payload.chat.id),
        ];
      })
           .addCase(sendAiMessageThunk.rejected, (state, action) => {
        state.sending = false;
        // Remove the optimistic message so the user can retry
        if (state.messages[state.messages.length - 1]?.role === 'user') {
          state.messages.pop();
        }
        state.error = action.payload ?? 'The assistant is unavailable right now.';
        // The chat no longer exists: start fresh so the retry creates a new one
        if (action.payload === AI_CHAT_NOT_FOUND) {
          const missingId = action.meta.arg.chatId;
          state.chats = state.chats.filter((chat) => chat.id !== missingId);
          state.activeChatId = null;
          state.messages = [];
        }
      })

      .addCase(deleteAiChatThunk.fulfilled, (state, action) => {
        state.chats = state.chats.filter((chat) => chat.id !== action.payload);
        if (state.activeChatId === action.payload) {
          state.activeChatId = null;
          state.messages = [];
          state.isEmergency = false;
        }
      })
      .addCase(deleteAiChatThunk.rejected, (state, action) => {
        state.error = action.payload ?? 'Failed to delete this conversation.';
      });
  },
});

export const { startNewAiChat, clearAiError } = aiSlice.actions;
export default aiSlice.reducer;