"use client";

import { IconSparkles } from "@tabler/icons-react";
import { Maximize2, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import ChatBubble from "@/components/chat/bubble";
import ChatInput from "@/components/chat/input";
import { useApp } from "@/contexts/app";
import { useChat } from "@/contexts/chat";
import { usePlanner } from "@/contexts/planner";
import { useFormBuilderActions } from "@/hooks/use-form-builder-actions";
import { MODEL_LABEL } from "@/lib/services/ai";

const SUGGESTIONS = [
  "Add an email field",
  "Add a dropdown",
  "Summarize this form",
];

const ChatPanel = () => {
  const endRef = useRef<HTMLDivElement | null>(null);
  const { messages, streaming, hydrated, credits, send, stop, clear } =
    useChat();
  const { addElementToCurrentPage } = useFormBuilderActions();
  const currentPageNumber = useApp((state) => {
    const index = state.formPages.findIndex(
      (page) => page.id === state.currentPageId,
    );
    return index >= 0 ? index + 1 : 1;
  });

  const outOfCredits = credits !== null && credits <= 0;
  const openPlanner = usePlanner((s) => s.openWindow);

  const handleSend = (text: string) => {
    const { formPages } = useApp.getState();
    void send(text, { pages: formPages, currentPageNumber }, (action) => {
      if (action.type === "addField") {
        addElementToCurrentPage(action.fieldType);
        // Keep the conversation visible after the edit.
        useApp.getState().setRightPanelTab("ai");
      }
    });
  };

  const retryLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) handleSend(lastUser.text);
  };

  // Keep the latest message in view while the reply streams in.
  const lastText = messages.at(-1)?.text ?? "";
  const messageCount = messages.length;
  useEffect(() => {
    if (messageCount === 0) return;
    void lastText;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messageCount, lastText]);

  return (
    <div className="flex min-h-0 flex-col w-full h-full">
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-2">
        <p className="text-xs font-medium text-muted-foreground">
          AI assistant
        </p>
        <button
          type="button"
          onClick={() => openPlanner()}
          aria-label="Expand: plan with AI"
          title="Plan with AI (voice or type)"
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium hover:bg-muted"
        >
          <Maximize2 className="size-3.5" />
          Expand
        </button>
      </div>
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
              powered by <span className="font-medium">{MODEL_LABEL}</span>
            </p>
            <br />
            {hydrated && messages.length === 0 ? (
              <button
                type="button"
                onClick={() => openPlanner("voice")}
                className="mb-2 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90"
              >
                Plan a new form with AI
              </button>
            ) : null}
            {hydrated && messages.length === 0 ? (
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={streaming || outOfCredits}
                    onClick={() => handleSend(suggestion)}
                    className="rounded-full bg-muted px-3 py-1 text-xs text-foreground transition-colors hover:bg-foreground/10 disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : messages.length > 0 ? (
              <div className="flex items-center gap-2">
                <p className="text-xs bg-muted/10 px-3 py-1 rounded-full">
                  Conversation
                </p>
                <button
                  type="button"
                  onClick={() => void clear()}
                  disabled={streaming}
                  aria-label="Clear conversation"
                  className="rounded-full p-1 hover:bg-muted disabled:opacity-50"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            ) : null}
          </div>
          {messages.map((m, index) => (
            <ChatBubble
              key={m.id}
              message={m.text}
              isAI={m.role === "assistant"}
              streaming={m.status === "streaming"}
              error={m.status === "error"}
              onRetry={
                m.status === "error" && index === messages.length - 1
                  ? retryLast
                  : undefined
              }
            />
          ))}
          {outOfCredits ? (
            <p className="text-center text-xs text-muted-foreground">
              You&apos;re out of AI credits.
            </p>
          ) : null}
          <div ref={endRef} />
        </div>
      </div>
      <ChatInput
        onSend={handleSend}
        onStop={stop}
        disabled={!hydrated || outOfCredits}
        loading={streaming}
        model={MODEL_LABEL}
        currentPage={currentPageNumber}
      />
    </div>
  );
};

export default ChatPanel;
