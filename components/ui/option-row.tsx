import { Check } from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** The dot or tick drawn inside an option row. */
export function OptionMark({
  type,
  checked,
  className,
}: {
  type: "radio" | "checkbox";
  checked: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-[18px] shrink-0 place-items-center transition-shadow",
        type === "radio" ? "rounded-full" : "rounded-md",
        checked
          ? type === "radio"
            ? "bg-white inset-ring-[5px] inset-ring-primary"
            : "bg-primary text-white"
          : "inset-ring-[1.5px] inset-ring-border-strong",
        className,
      )}
    >
      {checked && type === "checkbox" ? (
        <Check className="size-3" strokeWidth={3} />
      ) : null}
    </span>
  );
}

/** Radio or checkbox where the whole row is the target. */
export function OptionRow({
  type,
  name,
  value,
  checked,
  onChange,
  disabled,
  className,
  children,
  ...rest
}: {
  type: "radio" | "checkbox";
  name?: string;
  value?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
} & Pick<
  React.ComponentProps<"input">,
  "aria-describedby" | "aria-invalid" | "required" | "id"
>) {
  return (
    <label
      className={cn(
        "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-4 text-[15px] transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring/60 has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background",
        checked
          ? "bg-primary-soft font-semibold inset-ring-[1.5px] inset-ring-primary"
          : "bg-muted hover:bg-surface-2",
        disabled && "pointer-events-none opacity-45",
        className,
      )}
    >
      <input
        {...rest}
        type={type}
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
      />
      <OptionMark type={type} checked={checked} />
      <span className="min-w-0 flex-1 py-2.5">{children}</span>
    </label>
  );
}
