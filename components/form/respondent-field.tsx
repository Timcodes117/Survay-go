"use client";

import FormElementRenderer from "@/components/form/element-renderer";
import { isAnswerable } from "@/lib/form/respondent";
import { formatBytes } from "@/lib/format";
import type { FormField } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RespondentFieldProps {
  field: FormField;
  value: unknown;
  error?: string | null;
  disabled?: boolean;
  onChange: (value: unknown) => void;
}

/** One question on the public form: title, help, input and error. */
export function RespondentField({
  field,
  value,
  error,
  disabled,
  onChange,
}: RespondentFieldProps) {
  if (!isAnswerable(field)) {
    return <FormElementRenderer element={field} />;
  }

  const errorId = `${field.id}-error`;
  const selectedFile =
    typeof File !== "undefined" && value instanceof File ? value : null;

  return (
    <fieldset
      data-field-id={field.id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className={cn(
        "w-full space-y-2 rounded-lg border p-6 transition-colors",
        error ? "border-destructive/60 bg-destructive/5" : "border-border",
      )}
    >
      <legend className="sr-only">{field.title}</legend>
      <p className="font-bold" aria-hidden>
        {field.title}
        {field.required ? (
          <span className="ml-1 text-destructive">*</span>
        ) : null}
      </p>
      {field.description ? (
        <p className="text-xs text-muted-foreground">{field.description}</p>
      ) : null}
      <FormElementRenderer
        element={field}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      {selectedFile ? (
        <p className="text-xs text-muted-foreground">
          Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
