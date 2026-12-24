import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm leading-none font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:brightness-90",
        destructive:
          "bg-[#dc2626] text-white hover:bg-[#c81e1e] active:brightness-90",
        dark: "bg-foreground text-background hover:bg-foreground/90",
        outline:
          "bg-card text-foreground inset-ring inset-ring-border-strong hover:bg-muted active:bg-surface-2",
        secondary: "bg-muted text-foreground hover:bg-surface-2",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
        link: "text-primary-text underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5",
        sm: "h-[30px] rounded-lg px-2.5 text-[13px]",
        lg: "h-11 px-5 text-[15px]",
        /** Full-height phone action (sheets, bottom bars). */
        xl: "h-[50px] rounded-xl px-5 text-[15px]",
        icon: "size-9 [&_svg:not([class*='size-'])]:size-4",
        "icon-sm":
          "size-[30px] rounded-lg [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-11 [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
