"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/**
 * Keeps a local draft while the user types and commits it on blur / Enter.
 * Commits only when the text actually changed, so focusing and leaving a
 * field never creates an empty undo step. External value changes (undo,
 * selecting another element) replace the draft unless the field is focused.
 */
function useDraft(value: string | number | undefined | null) {
  const external = String(value ?? "");
  const [draft, setDraft] = useState(external);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(external);
  }, [external]);

  return { external, draft, setDraft, focusedRef };
}

type DraftInputProps = Omit<
  ComponentProps<typeof Input>,
  "value" | "defaultValue" | "onChange" | "onBlur" | "onFocus"
> & {
  value: string | number | undefined | null;
  onCommit: (next: string) => void;
};

export function DraftInput({
  value,
  onCommit,
  onKeyDown,
  ...props
}: DraftInputProps) {
  const { external, draft, setDraft, focusedRef } = useDraft(value);

  return (
    <Input
      {...props}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={() => {
        focusedRef.current = false;
        if (draft !== external) onCommit(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          e.preventDefault();
          setDraft(external);
        }
        onKeyDown?.(e);
      }}
    />
  );
}

type DraftTextareaProps = Omit<
  ComponentProps<typeof Textarea>,
  "value" | "defaultValue" | "onChange" | "onBlur" | "onFocus"
> & {
  value: string | undefined | null;
  onCommit: (next: string) => void;
};

export function DraftTextarea({
  value,
  onCommit,
  onKeyDown,
  ...props
}: DraftTextareaProps) {
  const { external, draft, setDraft, focusedRef } = useDraft(value);

  return (
    <Textarea
      {...props}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={() => {
        focusedRef.current = false;
        if (draft !== external) onCommit(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          e.preventDefault();
          setDraft(external);
        }
        onKeyDown?.(e);
      }}
    />
  );
}
