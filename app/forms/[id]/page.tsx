"use client";

import { AlertCircle, Lock } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  PreviewBanner,
  PublicFormFooter,
  PublicFormHeader,
} from "@/components/public-form/chrome";
import { OneAtATimeForm } from "@/components/public-form/one-at-a-time-form";
import { SectionsForm } from "@/components/public-form/sections-form";
import { Skeleton } from "@/components/ui/skeleton";
import { buildSteps } from "@/lib/form/respondent";
import {
  api,
  errorMessage,
  type PublicForm,
  ServiceError,
} from "@/lib/services";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; form: PublicForm }
  | { kind: "unavailable"; title: string; message: string };

function Frame({
  title,
  preview,
  children,
}: {
  title?: string;
  preview?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      {preview ? <PreviewBanner /> : null}
      {title ? <PublicFormHeader title={title} /> : null}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-12">
        {children}
      </main>
      <PublicFormFooter />
    </div>
  );
}

function Notice({
  icon,
  title,
  message,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-muted">
        {icon}
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

export default function PublicFormPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<LoadState>({ kind: "loading" });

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

  if (state.kind === "loading") {
    return (
      <Frame>
        <output className="block space-y-4" aria-label="Loading form">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </output>
      </Frame>
    );
  }

  if (state.kind === "unavailable") {
    return (
      <Frame>
        <Notice
          icon={<AlertCircle className="size-6 text-muted-foreground" />}
          title={state.title}
          message={state.message}
        />
      </Frame>
    );
  }

  const loaded = state.form;

  if (!loaded.acceptingResponses && !loaded.isPreview) {
    return (
      <Frame title={loaded.title}>
        <Notice
          icon={<Lock className="size-6 text-muted-foreground" />}
          title="This form is closed"
          message="It's no longer accepting responses."
        />
      </Frame>
    );
  }

  if (steps.length === 0) {
    return (
      <Frame title={loaded.title} preview={loaded.isPreview}>
        <Notice
          icon={<AlertCircle className="size-6 text-muted-foreground" />}
          title="No questions yet"
          message="This form doesn't have any questions yet."
        />
      </Frame>
    );
  }

  return loaded.formStyle === "one-at-a-time" ? (
    <OneAtATimeForm form={loaded} steps={steps} />
  ) : (
    <SectionsForm form={loaded} steps={steps} />
  );
}
