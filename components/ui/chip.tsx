import type * as React from "react";
import type { FormStatus } from "@/lib/services/types";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "bg-muted text-muted-foreground",
  live: "bg-success-soft text-success",
  blue: "bg-primary-soft text-primary-text",
  warn: "bg-warn-soft text-warn",
  bad: "bg-destructive-soft text-destructive",
} as const;

/** Small rounded status label. */
export function Chip({
  tone = "neutral",
  dot,
  className,
  children,
}: {
  tone?: keyof typeof TONES;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

export function StatusChip({ status }: { status: FormStatus }) {
  return status === "published" ? (
    <Chip tone="live" dot>
      Live
    </Chip>
  ) : (
    <Chip>Draft</Chip>
  );
}
