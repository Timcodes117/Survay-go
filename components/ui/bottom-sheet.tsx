"use client";

import * as SheetPrimitive from "@radix-ui/react-dialog";
import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Phone bottom sheet: slides up over a dimmed page, with a grab handle and
 * a title row. Used where desktop shows a menu or popover (New form, Add
 * element) so the choices get big tap targets.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <SheetPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <SheetPrimitive.Portal>
        <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <SheetPrimitive.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-3xl bg-card text-foreground shadow-pop outline-none",
            "data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=closed]:duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=open]:duration-300",
            className,
          )}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <span
            aria-hidden
            className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-border-strong"
          />
          <div className="shrink-0 px-5 pt-3 pb-2">
            <div className="min-w-0">
              <SheetPrimitive.Title className="text-lg font-semibold tracking-tight">
                {title}
              </SheetPrimitive.Title>
              {description ? (
                <SheetPrimitive.Description className="text-sm text-muted-foreground">
                  {description}
                </SheetPrimitive.Description>
              ) : null}
            </div>
          </div>
          <SheetPrimitive.Close className="sr-only">Close</SheetPrimitive.Close>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </SheetPrimitive.Content>
      </SheetPrimitive.Portal>
    </SheetPrimitive.Root>
  );
}

/** One tappable row in a bottom sheet: icon, label and a hint line. */
export function BottomSheetOption({
  icon,
  label,
  hint,
  trailing,
  tone,
  onSelect,
  disabled,
}: {
  icon: React.ReactNode;
  /** Blue for the suggested choice, red for a destructive one. */
  tone?: "primary" | "danger";
  label: string;
  hint?: string;
  trailing?: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl px-1 text-left outline-none hover:bg-muted focus-visible:bg-muted disabled:opacity-45",
        tone === "danger" && "text-destructive",
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-4",
          tone === "primary"
            ? "bg-primary-soft text-primary-text"
            : tone === "danger"
              ? "bg-destructive-soft"
              : "bg-muted",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{label}</span>
        {hint ? (
          <span className="block text-[13px] text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </span>
      {trailing}
    </button>
  );
}
