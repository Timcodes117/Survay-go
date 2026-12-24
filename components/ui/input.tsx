import type * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 px-3.5 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        "rounded-xl border-0 bg-muted text-[15px] text-foreground transition-[box-shadow,background-color] outline-none placeholder:text-subtle hover:bg-surface-2 focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-muted aria-invalid:ring-2 aria-invalid:ring-destructive/45",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
