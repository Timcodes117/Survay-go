"use client";

import { Check } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useApp } from "@/contexts/app";
import { useFormWorkspace } from "@/contexts/form-workspace";
import { isAnswerable } from "@/lib/form/respondent";
import { api, errorMessage, type FormStyle } from "@/lib/services";
import { cn } from "@/lib/utils";
import { DraftInput, DraftTextarea } from "../form/draft-input";
import { Label } from "../ui/label";
import { ScrollArea } from "../ui/scroll-area";

const FIELD_CLASS =
  "rounded-md border-0 bg-zinc-100 text-sm shadow-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-zinc-800/80";

export const FORM_STYLE_OPTIONS: {
  value: FormStyle;
  title: string;
  description: string;
}[] = [
  {
    value: "sections",
    title: "Sections",
    description:
      "A page of questions at a time, with a step sidebar. Best for longer forms.",
  },
  {
    value: "one-at-a-time",
    title: "One at a time",
    description:
      "One question per screen, Enter to continue. Best for short surveys.",
  },
];

/** Two option cards for picking how respondents move through the form. */
export function FormStylePicker({
  value,
  onChange,
  disabled,
}: {
  value: FormStyle;
  onChange: (value: FormStyle) => void;
  disabled?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="grid gap-2" disabled={disabled}>
      <legend className="sr-only">Form style</legend>
      {FORM_STYLE_OPTIONS.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg px-3.5 py-3 text-left transition-colors has-[:disabled]:opacity-60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              checked
                ? "bg-foreground/10"
                : "bg-zinc-100 hover:bg-foreground/[0.07] dark:bg-zinc-800/80",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full",
                checked
                  ? "bg-foreground text-background"
                  : "bg-background ring-1 ring-border",
              )}
            >
              {checked ? <Check className="size-3" strokeWidth={3} /> : null}
            </span>
            <span className="space-y-0.5">
              <span className="block text-sm font-semibold">
                {option.title}
              </span>
              <span className="block text-xs text-muted-foreground">
                {option.description}
              </span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** Loads and saves a form's style straight away (no Save button). */
export function useFormStyle(formId: string) {
  const [style, setStyle] = useState<FormStyle | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.settings.get(formId).then(
      (settings) => {
        if (!cancelled) setStyle(settings.formStyle);
      },
      (err) => {
        if (!cancelled) setError(errorMessage(err));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [formId]);

  const change = async (next: FormStyle) => {
    const previous = style;
    setStyle(next);
    setError(null);
    try {
      await api.settings.update(formId, { formStyle: next });
    } catch (err) {
      setStyle(previous);
      setError(errorMessage(err));
    }
  };

  return { style, error, change };
}

/** Shown in the Properties tab when no element is selected. */
export default function FormOverviewPanel() {
  const { formPages, currentPageId, setFormPages, setRightPanelTab } = useApp();
  const { formId } = useFormWorkspace();
  const { style, error, change } = useFormStyle(formId);

  const pageIndex = Math.max(
    0,
    formPages.findIndex((page) => page.id === currentPageId),
  );
  const page = formPages[pageIndex];
  const questionCount = formPages.reduce(
    (sum, p) => sum + p.elements.filter(isAnswerable).length,
    0,
  );
  const suggested: FormStyle =
    questionCount <= 10 ? "one-at-a-time" : "sections";

  const updatePage = (patch: { alias?: string; description?: string }) => {
    if (!page) return;
    setFormPages((pages) =>
      pages.map((p) => {
        if (p.id !== page.id) return p;
        const next = { ...p, ...patch };
        if (!next.description?.trim()) delete next.description;
        return next;
      }),
    );
  };

  return (
    <ScrollArea className="h-full w-full">
      <div className="space-y-6 p-3 px-8 py-5">
        {page ? (
          <section className="space-y-4">
            <header>
              <p className="text-sm font-semibold">Page settings</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Page {pageIndex + 1} of {formPages.length} ·{" "}
                {page.elements.length} element
                {page.elements.length === 1 ? "" : "s"}
              </p>
            </header>
            <div className="space-y-1.5">
              <Label htmlFor="page-name" className="text-xs">
                Page name
              </Label>
              <DraftInput
                id="page-name"
                className={cn("h-8", FIELD_CLASS)}
                value={page.alias}
                onCommit={(alias) =>
                  updatePage({ alias: alias.trim() || `Page ${pageIndex + 1}` })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Respondents see this in the step sidebar and as the page
                heading.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="page-intro" className="text-xs">
                Intro <span className="text-muted-foreground">· optional</span>
              </Label>
              <DraftTextarea
                id="page-intro"
                className={cn("min-h-[76px]", FIELD_CLASS)}
                placeholder="A sentence that tells people what this page is about."
                value={page.description ?? ""}
                onCommit={(description) => updatePage({ description })}
              />
            </div>
          </section>
        ) : null}

        <div className="h-px bg-border/70" />

        <section className="space-y-3">
          <header>
            <p className="text-sm font-semibold">Form style</p>
            <p className="mt-1 text-xs text-muted-foreground">
              How respondents move through the form. Your questions stay the
              same.
            </p>
          </header>
          {style ? (
            <FormStylePicker value={style} onChange={change} />
          ) : (
            <div className="h-36 animate-pulse rounded-lg bg-muted" />
          )}
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          {questionCount > 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Suggested for this form:{" "}
              {suggested === "one-at-a-time" ? "One at a time" : "Sections"} (
              {questionCount} question{questionCount === 1 ? "" : "s"})
            </p>
          ) : null}
        </section>

        <div className="h-px bg-border/70" />

        <section className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Select an element on the canvas to edit it here, or let the
            assistant build for you.
          </p>
          <button
            type="button"
            onClick={() => setRightPanelTab("ai")}
            className="rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-medium hover:bg-foreground/10 dark:bg-zinc-800/80"
          >
            Open assistant
          </button>
        </section>
      </div>
    </ScrollArea>
  );
}
