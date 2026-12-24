"use client";

import { CircleCheck } from "lucide-react";
import { useToast } from "@/contexts/toast";

/** Dark pill at the bottom of the screen for quick messages and undo. */
export function Toaster() {
  const toast = useToast((s) => s.toast);
  const dismiss = useToast((s) => s.dismiss);
  const Icon = toast?.icon ?? CircleCheck;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[max(1.75rem,env(safe-area-inset-bottom))] z-[70] flex justify-center"
    >
      {toast ? (
        <div
          key={toast.id}
          className="pointer-events-auto flex min-h-[46px] max-w-full animate-in items-center gap-3 rounded-[14px] bg-foreground py-1.5 pr-2 pl-4 text-sm text-background shadow-pop fade-in-0 slide-in-from-bottom-3"
        >
          <Icon className="size-3.5 shrink-0" />
          <span className="min-w-0 truncate pr-2">{toast.message}</span>
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                dismiss(toast.id);
              }}
              className="h-8 shrink-0 rounded-[9px] bg-background/16 px-3 font-semibold outline-none hover:bg-background/25 focus-visible:ring-2 focus-visible:ring-background"
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
