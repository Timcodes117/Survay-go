"use client";

import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  Loader2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FormElementRenderer from "@/components/form/element-renderer";
import { Button } from "@/components/ui/button";
import {
  type FormStep,
  isAnswerable,
  isEmpty,
  validateAnswer,
} from "@/lib/form/respondent";
import { formatBytes } from "@/lib/format";
import { errorMessage, type PublicForm } from "@/lib/services";
import type { ChoiceField, FormField } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PreviewBanner, PublicFormFooter, SubmitError } from "./chrome";
import { submitAnswers } from "./submit";
import { ThankYouMessage } from "./thank-you";

interface Screen {
  field: FormField;
  stepTitle: string;
  /** 1-based question number, or null for a statement such as a heading. */
  number: number | null;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const isChoice = (field: FormField): field is ChoiceField =>
  field.type === "radio" || field.type === "checkbox";

/** One screen per question. Headings and text blocks get their own screen; dividers are skipped. */
function buildScreens(steps: FormStep[]): Screen[] {
  const screens: Screen[] = [];
  let number = 0;
  for (const step of steps) {
    for (const field of step.elements) {
      if (field.type === "divider" || field.type === "pageBreak") continue;
      const answerable = isAnswerable(field);
      if (answerable) number += 1;
      screens.push({
        field,
        stepTitle: step.title,
        number: answerable ? number : null,
      });
    }
  }
  return screens;
}

function LetterChoices({
  field,
  value,
  disabled,
  onChange,
}: {
  field: ChoiceField;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
}) {
  const isRadio = field.type === "radio";
  const selected = Array.isArray(value) ? (value as string[]) : [];
  const options = field.options.slice(0, LETTERS.length);
  return (
    <fieldset className="grid gap-2.5 sm:grid-cols-2">
      <legend className="sr-only">{field.title}</legend>
      {options.map((option, index) => {
        const checked = isRadio ? value === option : selected.includes(option);
        const id = `${field.id}-${index}`;
        return (
          <label
            // biome-ignore lint/suspicious/noArrayIndexKey: options are plain strings and may repeat
            key={index}
            htmlFor={id}
            className={cn(
              "flex min-h-14 cursor-pointer items-center gap-3.5 rounded-xl px-4 py-3 text-base transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring sm:text-[17px]",
              checked
                ? "bg-foreground/10 font-semibold"
                : "bg-muted hover:bg-foreground/[0.07]",
            )}
          >
            <input
              id={id}
              type={isRadio ? "radio" : "checkbox"}
              name={field.id}
              value={option}
              checked={checked}
              disabled={disabled}
              onChange={(e) => {
                if (isRadio) onChange(option);
                else if (e.target.checked) onChange([...selected, option]);
                else onChange(selected.filter((v) => v !== option));
              }}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md text-[13px] font-semibold",
                checked
                  ? "bg-foreground text-background"
                  : "bg-background text-muted-foreground",
              )}
            >
              {checked ? (
                <Check className="size-4" strokeWidth={3} />
              ) : (
                LETTERS[index]
              )}
            </span>
            {option}
          </label>
        );
      })}
    </fieldset>
  );
}

/**
 * Quiet question map on the left edge of wide screens: one dash per
 * question, the current one long and dark, answered ones darker. Earlier
 * questions can be revisited by clicking their dash.
 */
function QuestionRail({
  screens,
  index,
  values,
  onJump,
}: {
  screens: Screen[];
  index: number;
  values: Record<string, unknown>;
  onJump: (index: number) => void;
}) {
  return (
    <nav
      aria-label="Questions"
      className="fixed top-1/2 left-6 z-10 hidden -translate-y-1/2 xl:block"
    >
      <ol className="flex flex-col gap-2.5">
        {screens.map((s, i) => {
          if (s.number === null) return null;
          const current = i === index;
          const answered = !isEmpty(values[s.field.id]);
          return (
            <li key={s.field.id}>
              <button
                type="button"
                onClick={() => onJump(i)}
                disabled={i > index}
                aria-current={current ? "step" : undefined}
                aria-label={`Question ${s.number}: ${s.field.title}${answered ? " (answered)" : ""}`}
                title={s.field.title}
                className="group flex h-3 items-center disabled:cursor-default"
              >
                <span
                  className={cn(
                    "block h-[3px] rounded-full transition-all duration-300",
                    current
                      ? "w-8 bg-foreground"
                      : answered
                        ? "w-4 bg-foreground/45 group-hover:bg-foreground/70"
                        : "w-4 bg-foreground/15",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** A form shown one question at a time, moved through with Enter or the arrows. */
export function OneAtATimeForm({
  form,
  steps,
}: {
  form: PublicForm;
  steps: FormStep[];
}) {
  const screens = useMemo(() => buildScreens(steps), [steps]);
  const total = screens.filter((s) => s.number !== null).length;
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const startedAt = useRef(Date.now());
  const mainRef = useRef<HTMLDivElement>(null);
  const advanceTimer = useRef<number | null>(null);

  const screen = screens[index];
  const field = screen?.field;
  const isLast = index === screens.length - 1;
  const answeredBefore = screens
    .slice(0, index)
    .filter((s) => s.number !== null).length;
  const percent = total ? Math.round((answeredBefore / total) * 100) : 0;

  const submit = useCallback(async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitAnswers(form, steps, values, startedAt.current);
      setSubmitted(true);
    } catch (e) {
      setSubmitError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }, [form, steps, values]);

  const next = useCallback(
    (valuesNow: Record<string, unknown> = values) => {
      if (!field || submitting) return;
      const problem = validateAnswer(field, valuesNow[field.id]);
      if (problem) {
        setError(problem);
        return;
      }
      setError(null);
      if (isLast) {
        void submit();
      } else {
        setIndex((i) => i + 1);
      }
    },
    [field, isLast, submit, submitting, values],
  );

  const back = useCallback(() => {
    setError(null);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const setValue = (value: unknown) => {
    if (!field) return;
    const nextValues = { ...values, [field.id]: value };
    setValues(nextValues);
    setError(null);
    // A single choice moves on by itself, like picking an answer out loud.
    if (field.type === "radio" && !isLast) {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
      advanceTimer.current = window.setTimeout(() => next(nextValues), 350);
    }
  };

  // Focus the input of each new question.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refocus per question
  useEffect(() => {
    if (submitted) return;
    const el = mainRef.current?.querySelector<HTMLElement>(
      "input:not([type=hidden]):not(.sr-only), textarea, button[role=combobox]",
    );
    el?.focus({ preventScroll: true });
    return () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    };
  }, [submitted, field?.id]);

  // Enter moves on; letters pick choices when you aren't typing.
  useEffect(() => {
    if (submitted || !field) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing =
        target.tagName === "TEXTAREA" ||
        (target.tagName === "INPUT" &&
          !["radio", "checkbox"].includes((target as HTMLInputElement).type));
      if (event.key === "Enter") {
        if (target.tagName === "TEXTAREA" && !(event.metaKey || event.ctrlKey))
          return;
        if (target.closest("[role=listbox]")) return;
        if (
          target.tagName === "BUTTON" &&
          target.getAttribute("type") !== "submit" &&
          !target.closest("label")
        )
          return;
        event.preventDefault();
        next();
        return;
      }
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isChoice(field) && /^[a-z]$/i.test(event.key)) {
        const option = field.options[LETTERS.indexOf(event.key.toUpperCase())];
        if (option === undefined) return;
        event.preventDefault();
        if (field.type === "radio") setValue(option);
        else {
          const selected = Array.isArray(values[field.id])
            ? (values[field.id] as string[])
            : [];
          setValue(
            selected.includes(option)
              ? selected.filter((v) => v !== option)
              : [...selected, option],
          );
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const restart = () => {
    setValues({});
    setError(null);
    setSubmitted(false);
    setIndex(0);
    startedAt.current = Date.now();
  };

  const selectedFile =
    field && typeof File !== "undefined" && values[field.id] instanceof File
      ? (values[field.id] as File)
      : null;

  return (
    <div className="flex min-h-dvh flex-col">
      {form.isPreview ? <PreviewBanner /> : null}
      <div
        className="h-1 bg-muted"
        role="progressbar"
        aria-label="Form progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={submitted ? total : answeredBefore}
      >
        <div
          className="h-full bg-foreground transition-[width] duration-300"
          style={{ width: `${submitted ? 100 : percent}%` }}
        />
      </div>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-12">
        <p className="truncate text-base font-bold sm:text-lg">{form.title}</p>
        {!submitted && screen ? (
          <p className="shrink-0 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{screen.stepTitle} · </span>
            {Math.min(answeredBefore + 1, total)} of {total}
          </p>
        ) : null}
      </header>

      {!submitted && total > 1 ? (
        <QuestionRail
          screens={screens}
          index={index}
          values={values}
          onJump={(i) => {
            setError(null);
            setIndex(i);
          }}
        />
      ) : null}
      <main
        ref={mainRef}
        className="flex flex-1 items-center justify-center px-5 py-10 sm:px-12"
      >
        {submitted ? (
          <ThankYouMessage form={form} onAgain={restart} centered />
        ) : field ? (
          <form
            key={field.id}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              next();
            }}
            className="w-full max-w-2xl space-y-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3"
          >
            {screen.number !== null ? (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                {screen.number} <ArrowRight className="size-3.5" />
              </p>
            ) : null}
            {screen.number !== null ? (
              <div className="space-y-2.5">
                <h1 className="text-2xl leading-tight font-semibold sm:text-4xl">
                  {field.title}
                  {field.required ? (
                    <span className="ml-2 align-middle text-base font-normal text-muted-foreground">
                      · required
                    </span>
                  ) : null}
                </h1>
                {field.description ? (
                  <p className="text-base text-muted-foreground sm:text-lg">
                    {field.description}
                  </p>
                ) : null}
              </div>
            ) : null}

            {isChoice(field) ? (
              <LetterChoices
                field={field}
                value={values[field.id]}
                disabled={submitting}
                onChange={setValue}
              />
            ) : (
              <div className={screen.number === null ? "text-lg" : undefined}>
                <FormElementRenderer
                  element={field}
                  value={values[field.id]}
                  onChange={setValue}
                  disabled={submitting}
                  appearance="soft"
                />
              </div>
            )}
            {selectedFile ? (
              <p className="text-sm text-muted-foreground">
                Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <SubmitError message={submitError} />

            <div className="hidden items-center gap-3.5 pt-1 sm:flex">
              <Button
                type="submit"
                disabled={submitting}
                className="h-12 rounded-lg bg-foreground px-7 text-base font-semibold text-background hover:bg-foreground/90"
              >
                {submitting ? <Loader2 className="animate-spin" /> : null}
                {isLast ? "Submit" : screen.number === null ? "Continue" : "OK"}
              </Button>
              <span className="flex items-center gap-1 text-[13px] text-muted-foreground">
                press{" "}
                <b className="flex items-center gap-1 font-semibold text-foreground/80">
                  {field.type === "textarea" || field.type === "address"
                    ? "Ctrl + Enter"
                    : "Enter"}
                  <CornerDownLeft className="size-3.5" />
                </b>
              </span>
            </div>
          </form>
        ) : null}
      </main>

      {!submitted ? (
        <>
          <div className="sticky bottom-0 flex gap-2.5 bg-background px-5 py-3.5 sm:hidden">
            <Button
              type="button"
              variant="secondary"
              aria-label="Previous question"
              className="size-13 rounded-xl"
              onClick={back}
              disabled={index === 0 || submitting}
            >
              <ChevronUp />
            </Button>
            <Button
              type="button"
              className="h-13 flex-1 rounded-xl bg-foreground text-base font-semibold text-background"
              onClick={() => next()}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="animate-spin" /> : null}
              {isLast ? "Submit" : "OK"}
            </Button>
          </div>
          <div className="mx-auto hidden w-full max-w-6xl items-center justify-between px-12 pb-6 sm:flex">
            <PublicFormFooter className="border-0 py-0" />
            <div className="flex gap-0.5 rounded-xl bg-muted p-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Previous question"
                className="h-10 w-11 rounded-lg hover:bg-background"
                onClick={back}
                disabled={index === 0 || submitting}
              >
                <ChevronUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Next question"
                className="h-10 w-11 rounded-lg hover:bg-background"
                onClick={() => next()}
                disabled={submitting}
              >
                <ChevronDown />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <PublicFormFooter />
      )}
    </div>
  );
}
