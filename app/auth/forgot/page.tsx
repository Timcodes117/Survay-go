"use client";

import { ExternalLink, Info, Loader2 } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { AuthHeading, BackLink, EMAIL_HINT } from "@/components/auth/parts";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { showToast } from "@/contexts/toast";
import { inboxFor } from "@/lib/auth-links";
import { api, errorMessage } from "@/lib/services";
import { EMAIL_RE } from "@/lib/services/people";

const RESEND_SECONDS = 60;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ demoLink?: string } | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    setEmail(new URLSearchParams(window.location.search).get("email") ?? "");
  }, []);

  useEffect(() => {
    if (!wait) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setError(EMAIL_HINT);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const again = sent !== null;
      setSent(await api.auth.requestPasswordReset(email));
      setWait(RESEND_SECONDS);
      if (again) showToast("Sent again");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!sent) {
    return (
      <form onSubmit={send} noValidate className="flex flex-col">
        <BackLink href="/auth/login" />
        <AuthHeading title="Reset your password">
          We’ll email a link that works for one hour.
        </AuthHeading>
        <Field label="Email" error={error} className="mt-6">
          <Input
            autoFocus
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
          />
        </Field>
        <Button
          type="submit"
          variant="dark"
          size="lg"
          disabled={busy}
          className="mt-4 rounded-xl max-sm:h-[50px]"
        >
          {busy ? <Loader2 className="animate-spin" /> : null}
          Email me a link
        </Button>
      </form>
    );
  }

  const inbox = inboxFor(email);
  return (
    <>
      <EmptyState
        titleAs="h1"
        illustration="mail-sent"
        title={<span className="text-[30px]">Check your email</span>}
        actions={
          <div className="flex flex-wrap justify-center gap-2 max-sm:w-full max-sm:flex-col">
            {inbox ? (
              <Button variant="dark" size="lg" asChild>
                <a href={inbox} target="_blank" rel="noopener noreferrer">
                  Open my email <ExternalLink />
                </a>
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="lg"
              className="tabular-nums"
              disabled={busy || wait > 0}
              onClick={() => void send()}
            >
              {wait
                ? `Send again in ${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")}`
                : "Send again"}
            </Button>
          </div>
        }
      >
        If {email.trim()} has an account, a reset link is on its way. It works
        for one hour.
      </EmptyState>
      {sent.demoLink ? (
        <Banner
          icon={Info}
          className="mt-6"
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href={sent.demoLink}>Open the link</Link>
            </Button>
          }
        >
          Email isn’t switched on yet.
        </Banner>
      ) : null}
      <p className="mt-6 text-center text-[13px] text-muted-foreground">
        Nothing after a minute? Look in spam, or{" "}
        <button
          type="button"
          onClick={() => setSent(null)}
          className="font-semibold text-foreground hover:underline"
        >
          try another email
        </button>
        .
      </p>
    </>
  );
}
