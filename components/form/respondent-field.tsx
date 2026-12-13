"use client";

import FormElementRenderer from "@/components/form/element-renderer";
import { isAnswerable } from "@/lib/form/respondent";
import { formatBytes } from "@/lib/format";
import type { FormField } from "@/lib/types";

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
      id={`q-${field.id}`}
      data-field-id={field.id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className="w-full min-w-0 scroll-mt-24 space-y-2.5"
    >
      <legend className="sr-only">{field.title}</legend>
      <div className="space-y-1" aria-hidden>
        <p className="text-base font-semibold leading-snug">
          {field.title}
          {field.required ? (
            <span className="ml-1.5 text-sm font-normal text-muted-foreground">
              · required
            </span>
          ) : null}
        </p>
        {field.description ? (
          <p className="text-sm text-muted-foreground">{field.description}</p>
        ) : null}
      </div>
      <FormElementRenderer
        element={field}
        value={value}
        onChange={onChange}
        disabled={disabled}
        appearance="soft"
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
