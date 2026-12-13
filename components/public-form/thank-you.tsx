"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { PublicForm } from "@/lib/services";
import { REDIRECT_SECONDS } from "./submit";

/** The message shown after a response is submitted, with the optional redirect. */
export function ThankYouMessage({
  form,
  onAgain,
  centered = false,
}: {
  form: PublicForm;
  onAgain: () => void;
  centered?: boolean;
}) {
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);
  const redirect = form.isPreview ? "" : form.successRedirectUrl;

  useEffect(() => {
    if (!redirect) return;
    if (seconds <= 0) {
      window.location.assign(redirect);
      return;
    }
    const timer = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [redirect, seconds]);

  return (
    <output
      className={`flex flex-col gap-5 ${centered ? "items-center text-center" : "items-start"}`}
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="size-8" strokeWidth={2.5} />
      </span>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        {form.isPreview ? "Preview submitted" : "Response submitted"}
      </h1>
      <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
        {form.isPreview
          ? "This was a preview, so nothing was saved."
          : form.thankYouMessage || "Thanks! Your response has been recorded."}
      </p>
      {redirect ? (
        <p className="text-sm text-muted-foreground">
          Redirecting in {seconds}s…{" "}
          <a href={redirect} className="underline underline-offset-2">
            Continue now
          </a>
        </p>
      ) : null}
      <Button
        variant="secondary"
        className="mt-1 h-12 rounded-lg px-6"
        onClick={onAgain}
      >
        Submit another response
      </Button>
    </output>
  );
}
