"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { RespondentField } from "@/components/form/respondent-field";
import { Button } from "@/components/ui/button";
import {
  type FormStep,
  isAnswerable,
  isEmpty,
  validateAnswer,
} from "@/lib/form/respondent";
import { errorMessage, type PublicForm } from "@/lib/services";
import { cn } from "@/lib/utils";
import {
  PreviewBanner,
  PublicFormFooter,
  PublicFormHeader,
  SubmitError,
} from "./chrome";
import { submitAnswers } from "./submit";
import { ThankYouMessage } from "./thank-you";

const questionLabel = (title: string) => title.trim() || "Untitled question";

function StepMark({ state, index }: { state: StepState; index: number }) {
  if (state === "done") {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="size-3" strokeWidth={3} aria-label="Completed" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
        state === "current"
          ? "bg-background text-foreground shadow-[inset_0_0_0_2px_currentColor]"
          : "bg-muted text-muted-foreground",
      )}
    >
      {index + 1}
    </span>
  );
}

type StepState = "done" | "current" | "upcoming";

/** The step list on the left: progress, steps, and the current step's questions. */
function StepSidebar({
  steps,
  current,
  completed,
  reachable,
  values,
  activeFieldId,
  onPick,
  onCollapse,
  finished = false,
}: {
  steps: FormStep[];
  current: number;
  completed: Set<number>;
  reachable: number;
  values: Record<string, unknown>;
  activeFieldId: string | null;
  onPick: (index: number) => void;
  onCollapse: () => void;
  finished?: boolean;
}) {
  const doneCount = finished ? steps.length : completed.size;
  const percent = Math.round((doneCount / steps.length) * 100);

  return (
    <nav
      aria-label="Form steps"
      className="sticky top-8 hidden w-64 shrink-0 self-start lg:block"
    >
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[13px] text-muted-foreground">Your progress</p>
        <button
          type="button"
          onClick={onCollapse}
          aria-label="Collapse steps"
          title="Collapse"
          className="-mr-1.5 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <PanelLeftClose className="size-4" />
        </button>
      </div>
      <div
        className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Steps completed"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={doneCount}
      >
        <div
          className="h-full rounded-full bg-foreground transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol className="space-y-1">
        {steps.map((step, index) => {
          const state: StepState =
            finished || (completed.has(index) && index !== current)
              ? "done"
              : index === current
                ? "current"
                : "upcoming";
          const questions =
            !finished && index === current
              ? step.elements.filter(isAnswerable)
              : [];
          return (
            <li key={step.key}>
              <button
                type="button"
                disabled={finished || index > reachable || index === current}
                onClick={() => onPick(index)}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left text-[15px] transition-colors disabled:cursor-default",
                  state === "current" &&
                    "bg-muted font-semibold text-foreground",
                  state === "done" && "text-muted-foreground",
                  state === "upcoming" && "text-muted-foreground/80",
                  index <= reachable &&
                    state !== "current" &&
                    !finished &&
                    "hover:bg-muted/60",
                )}
              >
                <StepMark state={state} index={index} />
                <span className="min-w-0 truncate">{step.title}</span>
              </button>
              {questions.length > 0 ? (
                <ul
                  aria-label={`Questions in ${step.title}`}
                  className="mt-1 mb-2 space-y-0.5 pl-11"
                >
                  {questions.map((field) => {
                    const answered = !isEmpty(values[field.id]);
                    const active = field.id === activeFieldId;
                    return (
                      <li key={field.id}>
                        <a
                          href={`#q-${field.id}`}
                          aria-current={active ? "location" : undefined}
                          onClick={(event) => {
                            event.preventDefault();
                            const el = document.getElementById(`q-${field.id}`);
                            el?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            });
                            el?.querySelector<HTMLElement>(
                              "input, textarea, button",
                            )?.focus({ preventScroll: true });
                          }}
                          className={cn(
                            "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm no-underline transition-colors hover:bg-muted/60",
                            active
                              ? "bg-muted font-semibold text-foreground"
                              : answered
                                ? "text-foreground/80"
                                : "text-muted-foreground",
                          )}
                        >
                          <span className="flex size-3.5 shrink-0 items-center justify-center">
                            {answered ? (
                              <Check
                                className="size-3.5"
                                strokeWidth={3}
                                aria-label="Answered"
                              />
                            ) : active ? (
                              <span className="size-1.5 rounded-full bg-foreground" />
                            ) : null}
                          </span>
                          <span className="min-w-0 truncate">
                            {questionLabel(field.title)}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Collapsed step list: one dash per page. Shown on tablets and narrow
 * laptops, and on wide screens when the respondent collapses the sidebar.
 */
function StepDashes({
  steps,
  current,
  completed,
  reachable,
  onPick,
  onExpand,
  alwaysVisible,
  finished = false,
}: {
  steps: FormStep[];
  current: number;
  completed: Set<number>;
  reachable: number;
  onPick: (index: number) => void;
  onExpand: () => void;
  /** True when the sidebar is collapsed, so the dashes show on wide screens too. */
  alwaysVisible: boolean;
  finished?: boolean;
}) {
  return (
    <nav
      aria-label="Form steps"
      className={cn(
        "sticky top-8 hidden w-8 shrink-0 self-start md:block",
        !alwaysVisible && "lg:hidden",
      )}
    >
      <button
        type="button"
        onClick={onExpand}
        aria-label="Show steps"
        title="Show steps"
        className="mb-4 hidden size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:flex"
      >
        <PanelLeftOpen className="size-4" />
      </button>
      <ol className="flex flex-col gap-3">
        {steps.map((step, index) => {
          const isCurrent = !finished && index === current;
          const done = finished || (completed.has(index) && !isCurrent);
          const clickable = !finished && !isCurrent && index <= reachable;
          return (
            <li key={step.key}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => onPick(index)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Step ${index + 1}: ${step.title}${done ? " (done)" : ""}`}
                title={step.title}
                className="group flex h-3 items-center disabled:cursor-default"
              >
                <span
                  className={cn(
                    "block h-[3px] rounded-full transition-all duration-300",
                    isCurrent
                      ? "w-8 bg-foreground"
                      : done
                        ? "w-5 bg-foreground/45 group-enabled:group-hover:bg-foreground/70"
                        : "w-5 bg-foreground/15",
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

/** Phone version of the step list: one bar per step, with names. */
function StepBar({
  steps,
  current,
  completed,
  finished = false,
}: {
  steps: FormStep[];
  current: number;
  completed: Set<number>;
  finished?: boolean;
}) {
  return (
    <div className="mb-8 space-y-2 md:hidden">
      <div
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
        }}
        aria-hidden
      >
        {steps.map((step, index) => (
          <div
            key={step.key}
            className={cn(
              "h-1 rounded-full",
              finished || completed.has(index)
                ? "bg-foreground"
                : index === current
                  ? "bg-foreground/40"
                  : "bg-muted",
            )}
          />
        ))}
      </div>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {finished ? (
          "All steps complete"
        ) : (
          <>
            Step {current + 1} of {steps.length} ·
            <span className="font-semibold text-foreground">
              {steps[current]?.title}
            </span>
          </>
        )}
      </p>
    </div>
  );
}

/** A form shown a page at a time, with a step sidebar on large screens. */
export function SectionsForm({
  form,
  steps,
}: {
  form: PublicForm;
  steps: FormStep[];
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [completed, setCompleted] = useState<Set<number>>(() => new Set());
  const [reachable, setReachable] = useState(0);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const startedAt = useRef(Date.now());
  const topRef = useRef<HTMLDivElement>(null);

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const multi = steps.length > 1;
  const nextTitle = steps[stepIndex + 1]?.title;

  const setValue = (fieldId: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
    setErrors((prev) => {
      if (!prev[fieldId]) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const validateStep = () => {
    if (!step) return true;
    const next: Record<string, string> = {};
    for (const field of step.elements) {
      const error = validateAnswer(field, values[field.id]);
      if (error) next[field.id] = error;
    }
    setErrors(next);
    const firstId = Object.keys(next)[0];
    if (firstId) {
      const el = document.getElementById(`q-${firstId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.querySelector<HTMLElement>("input, textarea, button")?.focus({
        preventScroll: true,
      });
    }
    return !firstId;
  };

  const goTo = (index: number) => {
    setErrors({});
    setActiveFieldId(null);
    setStepIndex(index);
    topRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validateStep()) return;
    setCompleted((prev) => new Set(prev).add(stepIndex));
    if (!isLast) {
      setReachable((r) => Math.max(r, stepIndex + 1));
      goTo(stepIndex + 1);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitAnswers(form, steps, values, startedAt.current);
      setSubmitted(true);
      topRef.current?.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      setSubmitError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const restart = () => {
    setValues({});
    setErrors({});
    setCompleted(new Set());
    setReachable(0);
    setSubmitted(false);
    setStepIndex(0);
    startedAt.current = Date.now();
  };

  const status = submitted
    ? "Complete"
    : multi
      ? `Step ${stepIndex + 1} of ${steps.length}`
      : undefined;

  return (
    <div className="flex min-h-dvh flex-col">
      {form.isPreview ? <PreviewBanner /> : null}
      <PublicFormHeader title={form.title} status={status} />
      <div ref={topRef} className="scroll-mt-0" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-10 lg:gap-16 px-5 pt-10 pb-16 sm:px-8 lg:pt-14">
        {multi ? (
          <StepDashes
            steps={steps}
            current={stepIndex}
            completed={completed}
            reachable={reachable}
            onPick={goTo}
            onExpand={() => setCollapsed(false)}
            alwaysVisible={collapsed}
            finished={submitted}
          />
        ) : null}
        {multi && !collapsed ? (
          <StepSidebar
            onCollapse={() => setCollapsed(true)}
            steps={steps}
            current={stepIndex}
            completed={completed}
            reachable={reachable}
            values={values}
            activeFieldId={activeFieldId}
            onPick={goTo}
            finished={submitted}
          />
        ) : null}

        <main
          className={cn(
            "min-w-0 max-w-2xl flex-1",
            collapsed &&
              "lg:mr-auto lg:ml-[max(0px,calc((100%-42rem)/2-6rem))]",
          )}
        >
          {multi ? (
            <StepBar
              steps={steps}
              current={stepIndex}
              completed={completed}
              finished={submitted}
            />
          ) : null}

          {submitted ? (
            <div className="pt-4">
              <ThankYouMessage form={form} onAgain={restart} />
            </div>
          ) : (
            <form
              onSubmit={onSubmit}
              noValidate
              className="space-y-8"
              onKeyDown={(event) => {
                // Enter in a text box moves to the next question instead of
                // submitting the page and flagging questions not reached yet.
                const target = event.target as HTMLElement;
                if (
                  event.key !== "Enter" ||
                  target.tagName !== "INPUT" ||
                  ["radio", "checkbox", "submit", "button", "file"].includes(
                    (target as HTMLInputElement).type,
                  )
                ) {
                  return;
                }
                const fields = Array.from(
                  event.currentTarget.querySelectorAll<HTMLElement>(
                    "[data-field-id]",
                  ),
                );
                const current = target.closest("[data-field-id]");
                const nextField =
                  fields[fields.indexOf(current as HTMLElement) + 1];
                const nextInput = nextField?.querySelector<HTMLElement>(
                  "input:not([type=hidden]), textarea, button",
                );
                if (!nextInput) return;
                event.preventDefault();
                nextInput.focus();
                nextField.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                });
              }}
              onFocusCapture={(event) => {
                const id = (event.target as HTMLElement)
                  .closest<HTMLElement>("[data-field-id]")
                  ?.getAttribute("data-field-id");
                if (id) setActiveFieldId(id);
              }}
            >
              <div key={`${step?.key}-head`} className="space-y-3">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {multi ? step?.title : form.title}
                </h1>
                {step?.description ? (
                  <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                ) : null}
              </div>

              <div key={step?.key} className="space-y-8">
                {step?.elements.map((field) => (
                  <RespondentField
                    key={field.id}
                    field={field}
                    value={values[field.id]}
                    error={errors[field.id]}
                    disabled={submitting}
                    onChange={(value) => setValue(field.id, value)}
                  />
                ))}
              </div>

              {Object.keys(errors).length > 0 ? (
                <p role="alert" className="text-sm text-destructive">
                  Please fix the highlighted questions to continue.
                </p>
              ) : null}
              <SubmitError message={submitError} />

              <div className="sticky bottom-0 -mx-5 flex items-center justify-between gap-3 bg-background px-5 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pt-2">
                {stepIndex > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-12 rounded-lg px-4"
                    onClick={() => goTo(stepIndex - 1)}
                    disabled={submitting}
                  >
                    <ArrowLeft size={16} /> Back
                  </Button>
                ) : (
                  <span />
                )}
                <Button
                  type="submit"
                  className="h-12 rounded-lg bg-foreground px-7 text-[15px] font-semibold text-background hover:bg-foreground/90"
                  disabled={submitting}
                >
                  {submitting ? <Loader2 className="animate-spin" /> : null}
                  {isLast
                    ? "Submit"
                    : nextTitle
                      ? `Next: ${nextTitle}`
                      : "Next"}
                  {!isLast ? <ArrowRight size={16} /> : null}
                </Button>
              </div>
            </form>
          )}
        </main>
      </div>
      <PublicFormFooter />
    </div>
  );
}
