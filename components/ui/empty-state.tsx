import type * as React from "react";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { cn } from "@/lib/utils";

/**
 * The one recipe for empty, loading, error and success screens:
 * illustration, short title, one sentence, then at most two buttons.
 */
export function EmptyState({
  illustration,
  title,
  children,
  actions,
  size = "default",
  panel,
  titleAs: Title = "h2",
  className,
}: {
  illustration: IllustrationName;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  size?: "sm" | "default" | "lg";
  /** Sit on a soft grey panel on larger screens. */
  panel?: boolean;
  titleAs?: "h1" | "h2" | "p";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        panel &&
          "max-sm:py-16 sm:rounded-[28px] sm:bg-muted sm:px-6 sm:py-16 md:py-20",
        className,
      )}
    >
      <Illustration
        name={illustration}
        className={
          size === "lg"
            ? "w-[280px] sm:w-[360px]"
            : size === "sm"
              ? "w-[220px]"
              : "w-[250px] sm:w-[280px]"
        }
      />
      <Title
        className={cn(
          "font-semibold tracking-[-0.02em]",
          size === "lg"
            ? "mt-5 text-[26px] leading-tight sm:text-[34px]"
            : size === "sm"
              ? "mt-4 text-[17px]"
              : "mt-5 text-[21px] leading-snug sm:text-[22px]",
        )}
      >
        {title}
      </Title>
      {children ? (
        <div
          className={cn(
            "mt-2 leading-[1.55] text-balance text-muted-foreground",
            size === "sm"
              ? "max-w-[300px] text-sm"
              : "max-w-[420px] text-[15px]",
          )}
        >
          {children}
        </div>
      ) : null}
      {actions ? (
        <div className="mt-[22px] flex flex-wrap justify-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
