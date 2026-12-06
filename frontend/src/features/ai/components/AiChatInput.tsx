import React, { useState } from 'react';

interface AiChatInputProps {
  onSend: (text: string) => Promise<boolean>;
  disabled: boolean;
}

const MAX_LENGTH = 1000;

export const AiChatInput: React.FC<AiChatInputProps> = ({ onSend, disabled }) => {
  const [text, setText] = useState('');

  const submit = async () => {
    const value = text.trim();
    if (!value || disabled) return;
    setText('');
    const ok = await onSend(value);
    if (!ok) setText(value); // restore so the user can retry
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <div className="flex items-end gap-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={MAX_LENGTH}
        rows={2}
        placeholder="Ask about pregnancy, nutrition, symptoms..."
        className="flex-1 resize-none rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      />
      <button
        type="button"
        onClick={() => void submit()}
        disabled={disabled || !text.trim()}
        className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        Send
      </button>
    </div>
  );
};