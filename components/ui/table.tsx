import type * as React from "react";
import { cn } from "@/lib/utils";

/** Table inside a rounded card. Scrolls sideways when it has to. */
export function DataTable({
  className,
  children,
  ...props
}: React.ComponentProps<"table">) {
  return (
    <div className="overflow-hidden rounded-[18px] border bg-card">
      <div className="overflow-x-auto">
        <table
          className={cn(
            "w-full border-collapse text-sm tabular-nums [&_tbody_tr:last-child_td]:border-0",
            className,
          )}
          {...props}
        >
          {children}
        </table>
      </div>
    </div>
  );
}

export function Th({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      className={cn(
        "border-b px-3.5 py-2.5 text-left font-medium whitespace-nowrap text-muted-foreground first:pl-5 last:pr-5",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      className={cn(
        "border-b px-3.5 py-3 whitespace-nowrap first:pl-5 last:pr-5",
        className,
      )}
      {...props}
    />
  );
}
