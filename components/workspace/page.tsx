import { RefreshCw } from "lucide-react";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Content column shared by the workspace pages. */
export function WorkspacePage({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 pt-5 pb-28 sm:px-8 sm:pt-10 sm:pb-16",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Page title, one line about the page, and its main actions. */
export function PageHeading({
  title,
  children,
  actions,
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-x-6 gap-y-4 sm:flex-wrap">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] sm:text-[30px] sm:leading-tight">
          {title}
        </h1>
        {children ? (
          <p className="mt-1.5 text-[15px] text-muted-foreground max-sm:hidden">
            {children}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </div>
  );
}

/** Shown when a page's data can't be loaded. */
export function LoadError({
  what,
  onRetry,
}: {
  /** "your files", "the people here". */
  what: string;
  onRetry: () => Promise<void>;
}) {
  return (
    <EmptyState
      panel
      className="max-sm:my-auto"
      illustration="error-broken"
      title={`We couldn’t load ${what}`}
      actions={
        <Button onClick={() => void onRetry()}>
          <RefreshCw /> Try again
        </Button>
      }
    >
      Nothing is lost. Trying again usually fixes it.
    </EmptyState>
  );
}

/** Placeholder rows in the shape of a workspace table. */
export function TableSkeleton({
  rows = 5,
  round,
}: {
  rows?: number;
  /** Circles for people, squares for forms. */
  round?: boolean;
}) {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[18px] border bg-card text-sm"
    >
      <div className="px-5 py-3 text-muted-foreground">Name</div>
      {Array.from({ length: rows }, (_, index) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
          key={index}
          className="flex items-center gap-4 border-t px-5 py-3.5"
        >
          <Skeleton className={cn("size-[34px]", round && "rounded-full")} />
          <Skeleton
            className="h-[13px]"
            style={{ width: Math.max(90, 180 - index * 18) }}
          />
          <span className="flex-1" />
          <Skeleton className="h-5 w-[60px] rounded-full" />
          <Skeleton className="h-3 w-[90px] max-sm:hidden" />
          <Skeleton className="h-3 w-6" />
        </div>
      ))}
    </div>
  );
}
