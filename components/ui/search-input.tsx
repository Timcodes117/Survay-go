"use client";

import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Compact filter box for lists and tables. */
export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Also the accessible name. */
  placeholder: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-[10px] bg-muted px-3.5 text-[13px] focus-within:ring-2 focus-within:ring-ring/45 focus-within:ring-offset-2 focus-within:ring-offset-background",
        className,
      )}
    >
      <Search className="size-3.5 shrink-0 text-subtle" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle max-sm:text-base"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className="-mr-1 grid size-5 place-items-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <X className="size-3" />
        </button>
      ) : null}
    </div>
  );
}
