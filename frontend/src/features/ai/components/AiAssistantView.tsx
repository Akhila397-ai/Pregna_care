import React, { useEffect, useRef, useState } from 'react';
import { confirmAction } from '@/shared/utils/confirmDialog';
import { notify } from '@/shared/utils/notify';
import { useAiAssistant } from '../hooks/useAssistant';
import { AiMessageBubble } from './AiMessageBubble';
import { AiChatInput } from './AiChatInput';

const SUGGESTIONS = [
  'What should I eat during the first trimester?',
  'Is light exercise safe during pregnancy?',
  'What symptoms are normal in the second trimester?',
];

export const AiAssistantView: React.FC = () => {
  const {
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
  } = useAiAssistant();

  const [historyOpen, setHistoryOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    clearError();
    void loadChats();
  }, [clearError, loadChats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleOpen = (chatId: string) => {
    setHistoryOpen(false);
    void openChat(chatId);
  };

  const handleDelete = async (chatId: string) => {
    const confirmed = await confirmAction({
      title: 'Delete this conversation?',
      text: 'All messages in this AI chat will be permanently removed.',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!confirmed) return;
    await deleteChat(chatId);
    notify.success('Conversation deleted.');
  };

  const handleNew = () => {
    setHistoryOpen(false);
    newChat();
  };

  return (
    <div className="flex h-[calc(100vh-11rem)] min-h-[480px] gap-4">
      {/* History */}
      <aside
        className={`${
          historyOpen ? 'flex' : 'hidden'
        } md:flex w-full md:w-64 shrink-0 flex-col rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3`}
      >
        <button
          type="button"
          onClick={handleNew}
          className="mb-3 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
        >
          + New chat
        </button>

        <div className="flex-1 space-y-1 overflow-y-auto">
          {chatsLoading && chats.length === 0 && (
            <p className="px-2 py-4 text-center text-xs text-[var(--text-muted)]">Loading...</p>
          )}
          {!chatsLoading && chats.length === 0 && (
            <p className="px-2 py-4 text-center text-xs text-[var(--text-muted)]">No conversations yet.</p>
          )}
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`group flex items-center gap-1 rounded-xl px-2.5 py-2 text-sm transition ${
                chat.id === activeChatId
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]/60'
              }`}
            >
              <button
                type="button"
                onClick={() => handleOpen(chat.id)}
                className="flex-1 truncate text-left cursor-pointer"
                title={chat.title}
              >
                {chat.title}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(chat.id)}
                aria-label="Delete conversation"
                className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Chat */}
      <section
        className={`${
          historyOpen ? 'hidden' : 'flex'
        } md:flex min-w-0 flex-1 flex-col rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-surface)]`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border-primary)] px-5 py-3.5">
          <div>
            <h1 className="text-base font-black text-[var(--text-primary)]">AI Assistant</h1>
            <p className="text-xs text-[var(--text-muted)]">General guidance, not medical advice</p>
          </div>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="md:hidden rounded-xl border border-[var(--border-primary)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            History
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
          {chatLoading && <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading...</p>}

          {!chatLoading && messages.length === 0 && (
            <div className="mx-auto max-w-md space-y-4 py-10 text-center">
              <h2 className="text-lg font-black text-[var(--text-primary)]">How can I help today?</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Ask about pregnancy, nutrition, symptoms or what to expect next.
              </p>
              <div className="flex flex-col gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    disabled={sending}
                    className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-2.5 text-sm text-[var(--text-secondary)] transition hover:border-emerald-500/50 hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <AiMessageBubble key={`${message.createdAt}-${index}`} message={message} />
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-md border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-3 text-sm text-[var(--text-muted)]">
                Thinking...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <footer className="space-y-2 border-t border-[var(--border-primary)] px-4 py-3 sm:px-5">
          {isEmergency && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              If this may be an emergency, contact your doctor or go to the nearest hospital now. In India, call 112.
            </div>
          )}

          {error && (
            <div className="flex items-start justify-between gap-3 rounded-2xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              <span>{error}</span>
              <button type="button" onClick={clearError} className="shrink-0 cursor-pointer" aria-label="Dismiss">
                ✕
              </button>
            </div>
          )}

          <AiChatInput onSend={send} disabled={sending || chatLoading} />
          <p className="text-center text-[11px] text-[var(--text-muted)]">
            PregnaCare Assistant can make mistakes. Always confirm with your doctor.
          </p>
        </footer>
      </section>
    </div>
  );
};