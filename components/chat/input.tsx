import { ArrowUp, FileIcon, Square } from "lucide-react";
import { useState } from "react";
import { Button } from "../ui/button";

interface ChatInputProps {
  onSend?: (message: string) => void;
  onStop?: () => void;
  placeholder?: string;
  model?: string;
  disabled?: boolean;
  loading?: boolean;
  currentPage?: number | string;
}

const ChatInput = ({
  onSend,
  onStop,
  placeholder = "Enter a prompt to start building..",
  model = "Gemini",
  disabled = false,
  loading = false,
  currentPage,
}: ChatInputProps) => {
  const [text, setText] = useState("");
  const canSend = !disabled && !loading && text.trim().length > 0;

  const send = () => {
    if (!canSend) return;
    onSend?.(text.trim());
    setText("");
  };

  return (
    <div className="w-full h-fit p-4">
      <div className="w-full h-fit rounded-xl border-[0.5px] p-3">
        <div className="flex flex-row gap-2 items-center">
          <p className="text-xs text-muted-foreground bg-muted-foreground/10 border-[0.5px] px-2 py-0.5 rounded-sm mb-1 flex items-center gap-1">
            <FileIcon size={12} />
            Page {currentPage} (active)
          </p>
        </div>
        <textarea
          placeholder={placeholder}
          aria-label="Message the AI assistant"
          className="w-full !h-[60px] max-h-[60px] resize-none text-sm outline-none mt-2"
          disabled={disabled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs px-2 text-muted-foreground">
            <b>Model:</b>
            <p>{model}</p>
          </div>

          {loading && onStop ? (
            <Button
              variant="secondary"
              className="rounded-xl text-sm !h-8"
              onClick={onStop}
            >
              Stop <Square size={12} />
            </Button>
          ) : (
            <Button
              variant="secondary"
              className="rounded-xl text-sm !h-8"
              onClick={send}
              disabled={!canSend}
            >
              Send <ArrowUp size={14} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatInput;
