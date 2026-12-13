"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Loader2,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { RespondentField } from "@/components/form/respondent-field";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  buildSteps,
  isAnswerable,
  toAnswerValue,
  validateAnswer,
} from "@/lib/form/respondent";
import {
  type AnswerValue,
  api,
  errorMessage,
  type PublicForm,
  ServiceError,
} from "@/lib/services";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; form: PublicForm }
  | { kind: "unavailable"; title: string; message: string };

const REDIRECT_SECONDS = 5;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-10 sm:py-16">
      <div className="flex-1">{children}</div>
      <footer className="pt-10 text-center text-xs text-muted-foreground">
        Powered by{" "}
        <Link href="/" className="!font-[TurretRoad] text-foreground">
          Survay Go
        </Link>
      </footer>
    </main>
  );
}

function Notice({
  icon,
  title,
  message,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-10 text-center shadow-sm">
      {icon}
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      {children}
    </div>
  );
}

function ThankYou({
  form,
  onAgain,
}: {
  form: PublicForm;
  onAgain: () => void;
}) {
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);
  const redirect = form.successRedirectUrl;

  useEffect(() => {
    if (!redirect || form.isPreview) return;
    if (seconds <= 0) {
      window.location.assign(redirect);
      return;
    }
    const timer = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [redirect, seconds, form.isPreview]);

  return (
    <Notice
      icon={<CheckCircle2 className="size-10 text-emerald-500" />}
      title={form.isPreview ? "Preview submitted" : "Response submitted"}
      message={
        form.isPreview
          ? "This was a preview, so nothing was saved."
          : form.thankYouMessage || "Thanks! Your response has been recorded."
      }
    >
      {redirect && !form.isPreview ? (
        <p className="text-xs text-muted-foreground">
          Redirecting in {seconds}s…{" "}
          <a href={redirect} className="underline underline-offset-2">
            Continue now
          </a>
        </p>
      ) : null}
      <Button variant="outline" className="mt-2 rounded-full" onClick={onAgain}>
        Submit another response
      </Button>
    </Notice>
  );
}

export default function PublicFormPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const startedAt = useRef(Date.now());
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const preview =
      new URLSearchParams(window.location.search).get("preview") === "1";
    let cancelled = false;
    api.forms
      .getPublic(id, { preview })
      .then((form) => {
        if (cancelled) return;
        setState({ kind: "ready", form });
        document.title = form.title;
      })
      .catch((error) => {
        if (cancelled) return;
        const notFound =
          error instanceof ServiceError && error.code === "not_found";
        setState({
          kind: "unavailable",
          title: notFound ? "Form not found" : "This form isn't available",
          message: notFound
            ? "Check the link, or ask the person who sent it for a new one."
            : errorMessage(error),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const form = state.kind === "ready" ? state.form : null;
  const steps = useMemo(() => (form ? buildSteps(form.pages) : []), [form]);
  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const progress = steps.length ? ((stepIndex + 1) / steps.length) * 100 : 0;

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
      const el = document.querySelector<HTMLElement>(
        `[data-field-id="${CSS.escape(firstId)}"]`,
      );
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.querySelector<HTMLElement>("input, textarea, button")?.focus({
        preventScroll: true,
      });
    }
    return !firstId;
  };

  const goTo = (index: number) => {
    setStepIndex(index);
    topRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form || !validateStep()) return;
    if (!isLast) {
      goTo(stepIndex + 1);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (!form.isPreview) {
        const answers: Record<string, AnswerValue> = {};
        for (const s of steps) {
          for (const field of s.elements) {
            if (isAnswerable(field)) {
              answers[field.id] = toAnswerValue(field, values[field.id]);
            }
          }
        }
        await api.responses.submit(form.id, answers, {
          durationSec: Math.round((Date.now() - startedAt.current) / 1000),
        });
      }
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
    setSubmitted(false);
    setStepIndex(0);
    startedAt.current = Date.now();
  };

  if (state.kind === "loading") {
    return (
      <Shell>
        <output className="block space-y-4" aria-label="Loading form">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </output>
      </Shell>
    );
  }

  if (state.kind === "unavailable") {
    return (
      <Shell>
        <Notice
          icon={<AlertCircle className="size-8 text-muted-foreground" />}
          title={state.title}
          message={state.message}
        />
      </Shell>
    );
  }

  const { form: loaded } = state;

  return (
    <Shell>
      <div ref={topRef} className="scroll-mt-10" />
      {loaded.isPreview ? (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
          <Eye className="size-4" />
          Preview of your draft. Submissions aren&apos;t saved.
        </div>
      ) : null}

      {submitted ? (
        <ThankYou form={loaded} onAgain={restart} />
      ) : !loaded.acceptingResponses && !loaded.isPreview ? (
        <Notice
          icon={<Lock className="size-8 text-muted-foreground" />}
          title={loaded.title}
          message="This form is no longer accepting responses."
        />
      ) : steps.length === 0 ? (
        <Notice
          icon={<AlertCircle className="size-8 text-muted-foreground" />}
          title={loaded.title}
          message="This form doesn't have any questions yet."
        />
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <header className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {loaded.title}
            </h1>
            {steps.length > 1 ? (
              <div className="space-y-1">
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuemin={1}
                  aria-valuemax={steps.length}
                  aria-valuenow={stepIndex + 1}
                  aria-label="Form progress"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Step {stepIndex + 1} of {steps.length}
                </p>
              </div>
            ) : null}
          </header>

          <div
            key={step?.key}
            className="space-y-6 rounded-2xl border bg-card p-6 shadow-sm sm:p-8"
          >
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
          {submitError ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {submitError}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            {stepIndex > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setErrors({});
                  goTo(stepIndex - 1);
                }}
                disabled={submitting}
              >
                <ArrowLeft size={14} /> Back
              </Button>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              className="rounded-full !text-white"
              disabled={submitting}
            >
              {submitting ? <Loader2 className="animate-spin" /> : null}
              {isLast ? "Submit" : "Next"}
              {!isLast ? <ArrowRight size={14} /> : null}
            </Button>
          </div>
        </form>
      )}
    </Shell>
  );
}
