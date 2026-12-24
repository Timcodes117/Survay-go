import {
  CircleAlert,
  CircleCheck,
  Info,
  type LucideIcon,
  TriangleAlert,
} from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

const KINDS = {
  neutral: { box: "bg-muted", icon: "", Icon: Info },
  info: { box: "bg-primary-soft", icon: "text-primary-text", Icon: Info },
  good: { box: "bg-success-soft", icon: "text-success", Icon: CircleCheck },
  warn: { box: "bg-warn-soft", icon: "text-warn", Icon: TriangleAlert },
  bad: {
    box: "bg-destructive-soft",
    icon: "text-destructive",
    Icon: CircleAlert,
  },
} as const;

/** Message that stays until the problem is gone. */
export function Banner({
  kind = "neutral",
  icon,
  action,
  className,
  children,
}: {
  kind?: keyof typeof KINDS;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const { box, icon: tint, Icon: Fallback } = KINDS[kind];
  const Icon = icon ?? Fallback;
  return (
    <div
      role={kind === "bad" ? "alert" : "status"}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2 text-sm leading-[1.45]",
        box,
        className,
      )}
    >
      <Icon className={cn("size-3.5 shrink-0", tint)} />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
