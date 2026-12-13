"use client";

import { IconSparkles } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import ChatBubble from "@/components/chat/bubble";
import ChatInput from "@/components/chat/input";
import { useApp } from "@/contexts/app";

export interface ChatMessage {
  id: string | number;
  text: string;
  isAI?: boolean;
}

interface ChatPanelProps {
  messages?: ChatMessage[];
  onSend?: (message: string) => void;
  disabled?: boolean;
  loading?: boolean;
}

/** Placeholder conversation until the assistant is wired to the backend. */
const PLACEHOLDER_MESSAGES: ChatMessage[] = [
  { id: 1, text: "Hello, how are you?", isAI: true },
  { id: 2, text: "I'm fine, thank you!", isAI: false },
];

const ChatPanel = ({
  messages = PLACEHOLDER_MESSAGES,
  onSend,
  disabled,
  loading,
}: ChatPanelProps) => {
  const endRef = useRef<HTMLDivElement | null>(null);
  const currentPageNumber = useApp((state) => {
    const index = state.formPages.findIndex(
      (page) => page.id === state.currentPageId,
    );
    return index >= 0 ? index + 1 : 1;
  });

  // Keep the latest message in view when the conversation grows.
  const messageCount = messages.length;
  useEffect(() => {
    if (messageCount === 0) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messageCount]);

  return (
    <div className="flex min-h-0 flex-col w-full h-full">
      <div className="flex-1 overflow-y-auto p-4">
        <div className="min-h-full flex flex-col justify-end space-y-2">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground text-center">
            <IconSparkles
              fill="var(--muted-foreground)"
              className="opacity-20"
              size={70}
            />
            <p className="text-lg font-medium">AI Assistant</p>
            <p className="text-xs">
              ask, create, modify and publish your projects with AI. the agent
              session memory is linked to each project created.
            </p>
            <p className="text-xs opacity-40">
              powered by <span className="font-medium">Gemini 2.1</span>
            </p>
            <br />
            <p className="text-xs bg-muted/10 px-3 py-1 rounded-full">Today</p>
          </div>
          {messages.map((m) => (
            <ChatBubble key={m.id} message={m.text} isAI={m.isAI} />
          ))}
          <div ref={endRef} />
        </div>
      </div>
      <ChatInput
        onSend={onSend}
        disabled={!!disabled}
        loading={!!loading}
        currentPage={currentPageNumber}
      />
    </div>
  );
};

export default ChatPanel;
