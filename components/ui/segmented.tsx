"use client";

import type * as React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Quiet number after the label. */
  count?: number;
  /** Needed when the label is only an icon. */
  ariaLabel?: string;
}

/** Row of joined choices; the current one sits on a raised card. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  fill,
  className,
}: {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Accessible name of the group. */
  label: string;
  /** Stretch the choices across the whole width. */
  fill?: boolean;
  className?: string;
}) {
  return (
    <fieldset
      aria-label={label}
      className={cn(
        "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-[11px] bg-muted p-[3px] [scrollbar-width:none]",
        fill && "flex w-full",
        className,
      )}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-[30px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 [&_svg]:size-3.5",
              on
                ? "bg-card font-semibold text-foreground shadow-soft"
                : "font-medium text-muted-foreground hover:text-foreground",
              fill && "flex-1",
            )}
          >
            {option.label}
            {option.count === undefined ? null : (
              <span className="font-normal text-subtle tabular-nums">
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </fieldset>
  );
}
