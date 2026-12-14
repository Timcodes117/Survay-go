"use client";

import * as SheetPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Phone bottom sheet: slides up over a dimmed page, with a grab handle, a
 * title row and a close button. Used where desktop shows a menu or popover
 * (New form, Add element) so the choices get big tap targets.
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
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-3xl bg-background text-foreground shadow-pop outline-none",
            "data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=closed]:duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=open]:duration-300",
            className,
          )}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <span
            aria-hidden
            className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-border-strong"
          />
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-2">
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
            <SheetPrimitive.Close className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring">
              <XIcon className="size-4" />
              <span className="sr-only">Close</span>
            </SheetPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
  onSelect,
  disabled,
}: {
  icon: React.ReactNode;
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
      className="flex min-h-16 w-full items-center gap-3.5 rounded-2xl px-3 text-left outline-none hover:bg-muted focus-visible:bg-muted disabled:opacity-50"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted [&_svg]:size-[18px]">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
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
