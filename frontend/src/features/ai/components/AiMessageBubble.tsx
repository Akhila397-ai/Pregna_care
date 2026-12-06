import React from 'react';
import ReactMarkdown from 'react-markdown';
import type { AiMessage } from '../types/ai.types';

interface AiMessageBubbleProps {
  message: AiMessage;
}

export const AiMessageBubble: React.FC<AiMessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-emerald-600 text-white rounded-br-md whitespace-pre-wrap break-words'
            : 'bg-[var(--bg-card)] border border-[var(--border-primary)] text-[var(--text-primary)] rounded-bl-md break-words'
        }`}
      >
        {isUser ? (
          message.content
        ) : (
          <ReactMarkdown
            components={{
              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
              ul: ({ children }) => <ul className="mb-2 last:mb-0 list-disc pl-5 space-y-1">{children}</ul>,
              ol: ({ children }) => <ol className="mb-2 last:mb-0 list-decimal pl-5 space-y-1">{children}</ol>,
              strong: ({ children }) => <strong className="font-bold">{children}</strong>,
              // Render links as plain text: never let model output create clickable links
              a: ({ children }) => <span className="underline">{children}</span>,
            }}
          >
            {message.content}
          </ReactMarkdown>
        )}
      </div>
    </div>
  );
};