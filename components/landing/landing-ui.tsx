import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Shared building blocks for the landing page sections. */

export const landingContainer = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";

/** Soft grey block used behind illustrations. */
export const landingSlab = "bg-muted";

/** Full-width tinted band behind a whole section. */
export const landingBand = "bg-muted/70";

/** White "screen" card used inside illustrations. */
export const landingUi =
  "rounded-xl border border-border bg-card text-foreground";

export function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center self-start rounded-full bg-muted px-2.5 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SectionTitle({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        "text-balance text-3xl font-medium tracking-tight sm:text-4xl lg:text-[42px] lg:leading-[1.1]",
        className,
      )}
    >
      {children}
    </h2>
  );
}

/** Small filled tick used in mock UI. */
export function TickDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid size-[18px] shrink-0 place-items-center rounded-full bg-foreground text-background",
        className,
      )}
    >
      <Check className="size-3" strokeWidth={3.4} />
    </span>
  );
}

/** Tick list used in the showcase rows and the dark band. */
export function ArrowList({
  items,
  className,
}: {
  items: readonly string[];
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-col gap-2 text-[15px]", className)}>
      {items.map((item) => (
        <li key={item} className="flex items-center gap-2.5">
          <Check
            aria-hidden
            className="size-4 shrink-0 text-primary-text"
            strokeWidth={2.2}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Step rail used by the one-at-a-time form style. */
export function StepRail({
  done,
  total,
  className,
}: {
  done: number;
  total: number;
  className?: string;
}) {
  return (
    <span aria-hidden className={cn("flex gap-1.5", className)}>
      {Array.from({ length: total }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative list
          key={i}
          className={cn(
            "h-1 flex-1 rounded-full",
            i < done ? "bg-foreground" : "bg-surface-2",
          )}
        />
      ))}
    </span>
  );
}

/** "Live" / "Beta" status chip: soft tint plus a word, never colour alone. */
export function StatusChip({
  status,
  className,
}: {
  status: "live" | "beta";
  className?: string;
}) {
  const live = status === "live";
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium",
        live ? "bg-success-soft text-success" : "bg-warn-soft text-warn",
        className,
      )}
    >
      {live && (
        <span aria-hidden className="size-1.5 rounded-full bg-current" />
      )}
      {live ? "Live" : "Beta"}
    </span>
  );
}
