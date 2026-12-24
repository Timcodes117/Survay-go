import type * as React from "react";
import { cn } from "@/lib/utils";

/** One card on a settings page. */
export function SettingsCard({
  title,
  description,
  aside,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Sits at the end of the title row. */
  aside?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={cn("rounded-[18px] border bg-card p-5 sm:p-6", className)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm leading-normal text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** A setting with its control at the end of the row. */
export function SettingRow({
  title,
  hint,
  stack,
  children,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  /** Put a wide control under the text on phones. */
  stack?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-x-5 gap-y-3 py-3.5 [&+&]:border-t",
        stack && "max-sm:flex-col max-sm:items-stretch",
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {hint ? (
          <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
