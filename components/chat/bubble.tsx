import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatBubbleProps {
  message: string;
  isAI?: boolean;
  streaming?: boolean;
  error?: boolean;
  onRetry?: () => void;
}

const ChatBubble = ({
  message,
  isAI = false,
  streaming = false,
  error = false,
  onRetry,
}: ChatBubbleProps) => {
  if (isAI) {
    return (
      <div className="w-full py-2">
        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            <p>{message || "The assistant couldn't answer."}</p>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 text-xs font-medium underline underline-offset-2"
              >
                Try again
              </button>
            ) : null}
          </div>
        ) : (
          <div className="text-sm leading-6 [&_li]:ml-4 [&_strong]:font-semibold [&_ul]:list-disc">
            {message ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message}
              </ReactMarkdown>
            ) : null}
            {streaming ? (
              <span
                aria-hidden
                className="inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-muted-foreground/60"
              />
            ) : null}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full flex justify-end py-2">
      <div className="w-fit max-w-[80%] bg-muted/60 rounded-2xl p-3">
        <p className="text-sm whitespace-pre-wrap">{message}</p>
      </div>
    </div>
  );
};

export default ChatBubble;
