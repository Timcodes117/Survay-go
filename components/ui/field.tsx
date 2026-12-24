import { CircleAlert } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Error line under a control. Says how to fix it. */
export function FieldError({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  if (!children) return null;
  return (
    <p
      id={id}
      role="alert"
      className={cn(
        "mt-2 flex items-start gap-1.5 text-[13px] leading-[1.4] text-destructive",
        className,
      )}
    >
      <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/**
 * Label, help text, one control and its error, wired together for screen
 * readers. The child gets its id, `aria-invalid` and `aria-describedby`.
 */
export function Field({
  label,
  optional,
  help,
  error,
  aside,
  className,
  children,
}: {
  label: React.ReactNode;
  optional?: boolean;
  help?: React.ReactNode;
  error?: React.ReactNode;
  /** Small link or note at the end of the label row. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactElement<{
    id?: string;
    "aria-invalid"?: boolean;
    "aria-describedby"?: string;
  }>;
}) {
  const auto = React.useId();
  const id = children.props.id ?? auto;
  const notes = [help && `${id}-help`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm leading-tight font-semibold">
          {label}
          {optional ? (
            <span className="text-[13px] font-normal text-muted-foreground">
              {" "}
              · optional
            </span>
          ) : null}
        </label>
        {aside}
      </div>
      {help ? (
        <p
          id={`${id}-help`}
          className="mt-[3px] text-[13px] text-muted-foreground"
        >
          {help}
        </p>
      ) : null}
      <div className="mt-2">
        {React.cloneElement(children, {
          id,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": notes || undefined,
        })}
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
