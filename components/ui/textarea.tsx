import type * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content flex min-h-16 w-full resize-none px-3.5 py-3 leading-normal",
        "rounded-xl border-0 bg-muted text-[15px] text-foreground transition-[box-shadow,background-color] outline-none placeholder:text-subtle hover:bg-surface-2 focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-muted aria-invalid:ring-2 aria-invalid:ring-destructive/45",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
