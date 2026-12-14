"use client";

import { useEffect, useState } from "react";
import { Illustration } from "@/components/illustration";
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
      {/* The art is 210px wide with the tick in its left 120px; nudge it so
          the tick, not the whole note, sits on the centre line. */}
      <Illustration
        name="thank-you"
        className={`w-[210px] ${centered ? "translate-x-[45px]" : ""}`}
      />
      <h1 className="text-3xl font-semibold tracking-tight sm:text-[40px]">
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
