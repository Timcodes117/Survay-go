"use client";

import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const EMAIL_HINT = "Enter a full email address, like name@example.com.";

export function AuthHeading({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <>
      <h1 className="text-[34px] leading-[1.12] font-semibold tracking-[-0.03em]">
        {title}
      </h1>
      {children ? (
        <p className="mt-2.5 text-[15px] leading-[1.55] text-muted-foreground">
          {children}
        </p>
      ) : null}
    </>
  );
}

/** Small "Back" above a heading: a link, or a button when it only steps back. */
export function BackLink({
  href,
  onClick,
}: {
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <ArrowLeft /> Back
    </>
  );
  const className = "mb-4 -ml-2.5 self-start";
  return href ? (
    <Button variant="ghost" size="sm" className={className} asChild>
      <Link href={href}>{inner}</Link>
    </Button>
  ) : (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={className}
      onClick={onClick}
    >
      {inner}
    </Button>
  );
}

/** The address someone is continuing with. */
export function EmailCard({
  email,
  onChange,
}: {
  email: string;
  /** Shows "Change" when set. */
  onChange?: () => void;
}) {
  return (
    <div className="mt-[18px] flex items-center gap-2.5 rounded-xl bg-muted px-3 py-2.5 text-sm">
      <span
        aria-hidden
        className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary-text"
      >
        {email.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1 truncate">{email}</span>
      {onChange ? (
        <button
          type="button"
          onClick={onChange}
          className="rounded text-[13px] font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Change
        </button>
      ) : null}
    </div>
  );
}

/** Password box with a button to show what was typed. Works inside Field. */
export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<typeof Input>
>(function PasswordInput({ className, ...props }, ref) {
  const [shown, setShown] = React.useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        ref={ref}
        type={shown ? "text" : "password"}
        className={cn("pr-12", className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="absolute inset-y-0 right-2 my-auto"
        onClick={() => setShown((on) => !on)}
      >
        {shown ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
});

export const MIN_PASSWORD = 8;

/** Four bars and one line of advice while someone picks a password. */
export function PasswordStrength({ value }: { value: string }) {
  const missing = MIN_PASSWORD - value.length;
  const hasNumber = /\d/.test(value);
  const hasSymbol = /[^\p{L}\p{N}\s]/u.test(value);
  const score = !value
    ? 0
    : missing > 0
      ? value.length > MIN_PASSWORD / 2
        ? 2
        : 1
      : value.length >= 14 || (hasNumber && hasSymbol && value.length >= 10)
        ? 4
        : hasNumber || hasSymbol || value.length >= 11
          ? 3
          : 2;
  const strong = score >= 3;
  const text = !value
    ? `At least ${MIN_PASSWORD} characters.`
    : missing > 0
      ? `Getting there. Add ${missing} more character${missing === 1 ? "" : "s"}.`
      : strong
        ? `Strong · ${value.length} characters${hasNumber ? ", includes a number" : ""}`
        : "Good enough. A number or a few more letters makes it stronger.";
  return (
    <div>
      <div aria-hidden className="mt-2.5 flex gap-1">
        {[1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            className={cn(
              "h-1 flex-1 rounded-full",
              bar > score
                ? "bg-surface-2"
                : strong
                  ? "bg-success"
                  : "bg-data-accent",
            )}
          />
        ))}
      </div>
      <p
        aria-live="polite"
        className={cn(
          "mt-1.5 text-[13px]",
          strong ? "text-success" : "text-muted-foreground",
        )}
      >
        {text}
      </p>
    </div>
  );
}
