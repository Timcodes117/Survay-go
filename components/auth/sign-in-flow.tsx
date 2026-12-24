"use client";

import { ArrowRight, Info, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  AuthHeading,
  BackLink,
  EMAIL_HINT,
  EmailCard,
  MIN_PASSWORD,
  PasswordInput,
  PasswordStrength,
} from "@/components/auth/parts";
import { GoogleGlyph } from "@/components/brand/google-glyph";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth";
import { nextFromLocation } from "@/lib/auth-links";
import { api, errorMessage, ServiceError } from "@/lib/services";
import { EMAIL_RE } from "@/lib/services/people";

type Step = "email" | "password" | "create";
type FieldName = "email" | "name" | "password";

const BIG = "w-full rounded-xl max-sm:h-[50px]";

/**
 * One sign-in screen for everyone: Google, or email first. After the email
 * step it asks for a password (existing account) or a name and a new
 * password (new account), so there is no separate sign-up page to find.
 */
export function SignInFlow() {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<{ field: FieldName; text: string }>();
  const [googleError, setGoogleError] = useState<string>();
  const [googleOnly, setGoogleOnly] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);
  const googleRef = useRef<HTMLButtonElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refocus on each step
  useEffect(() => {
    firstRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (googleOnly) googleRef.current?.focus();
  }, [googleOnly]);

  const address = email.trim().toLowerCase();
  const errorFor = (field: FieldName) =>
    error?.field === field ? error.text : null;

  const checkEmail = async () => {
    if (!EMAIL_RE.test(address)) {
      setError({ field: "email", text: EMAIL_HINT });
      return;
    }
    const { exists, hasPassword } = await api.auth.lookupEmail(address);
    if (exists && !hasPassword) {
      setGoogleOnly(true);
      return;
    }
    setPassword("");
    setStep(exists ? "password" : "create");
  };

  const finish = async () => {
    if (step === "create" && !name.trim()) {
      setError({ field: "name", text: "Enter your name." });
      return;
    }
    if (!password) {
      setError({ field: "password", text: "Enter your password." });
      return;
    }
    if (step === "create" && password.length < MIN_PASSWORD) {
      setError({
        field: "password",
        text: `Use at least ${MIN_PASSWORD} characters.`,
      });
      return;
    }
    await (step === "password"
      ? signIn(address, password)
      : signUp({ name, email: address, password }));
    router.replace(nextFromLocation());
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(undefined);
    setPending("email");
    try {
      await (step === "email" ? checkEmail() : finish());
    } catch (err) {
      setError({
        field: step === "email" ? "email" : "password",
        text:
          step === "password" &&
          err instanceof ServiceError &&
          err.code === "unauthenticated"
            ? "That password doesn’t match this account."
            : errorMessage(err),
      });
    } finally {
      setPending(null);
    }
  };

  const withGoogle = async () => {
    setGoogleError(undefined);
    setPending("google");
    try {
      await signInWithGoogle();
      router.replace(nextFromLocation());
    } catch (err) {
      setGoogleError(errorMessage(err));
    } finally {
      setPending(null);
    }
  };

  const restart = () => {
    setError(undefined);
    setStep("email");
  };

  if (step === "email") {
    const waiting = pending === "google";
    return (
      <form onSubmit={onSubmit} noValidate>
        <AuthHeading title="Build surveys your team actually wants to fill out.">
          {waiting
            ? "Finish signing in with Google in the window that opened."
            : "Sign in or create an account. We’ll work out which."}
        </AuthHeading>
        <Button
          ref={googleRef}
          type="button"
          variant="secondary"
          size="lg"
          className={`mt-7 ${BIG}`}
          disabled={!!pending}
          onClick={() => void withGoogle()}
        >
          {waiting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <GoogleGlyph className="size-[18px]" />
          )}
          {waiting ? "Waiting for Google" : "Continue with Google"}
        </Button>
        <FieldError>{googleError}</FieldError>
        <div className="my-[22px] flex items-center gap-3 text-xs text-subtle">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
        <Field label="Email" error={errorFor("email")}>
          <Input
            ref={firstRef}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setGoogleOnly(false);
              setError(undefined);
            }}
          />
        </Field>
        {googleOnly ? (
          <Banner kind="info" icon={Info} className="mt-3">
            This email signs in with Google. Use the button above.
          </Banner>
        ) : null}
        <Button
          type="submit"
          variant="dark"
          size="lg"
          className={`mt-3.5 ${BIG}`}
          disabled={!!pending || googleOnly}
        >
          {pending === "email" ? <Loader2 className="animate-spin" /> : null}
          Continue with email
          <ArrowRight />
        </Button>
        <p className="mt-[18px] text-center text-[13px] text-muted-foreground">
          By continuing, you agree to the{" "}
          <Link href="/terms" className="underline underline-offset-2">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
    );
  }

  const returning = step === "password";
  const resetHref = `/auth/forgot?email=${encodeURIComponent(address)}`;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col">
      <BackLink onClick={restart} />
      <AuthHeading title={returning ? "Welcome back" : "Create your account"} />
      <EmailCard email={address} onChange={restart} />
      {returning ? null : (
        <Field label="Your name" error={errorFor("name")} className="mt-[22px]">
          <Input
            ref={firstRef}
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(undefined);
            }}
          />
        </Field>
      )}
      <Field
        label={returning ? "Password" : "Choose a password"}
        error={errorFor("password")}
        className={returning ? "mt-[22px]" : "mt-[18px]"}
        aside={
          returning ? (
            <Link
              href={resetHref}
              className="rounded text-[13px] font-medium text-primary-text outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Forgot it?
            </Link>
          ) : undefined
        }
      >
        <PasswordInput
          ref={returning ? firstRef : undefined}
          autoComplete={returning ? "current-password" : "new-password"}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(undefined);
          }}
        />
      </Field>
      {returning ? null : <PasswordStrength value={password} />}
      <Button
        type="submit"
        variant="dark"
        size="lg"
        className={`mt-5 ${BIG}`}
        disabled={!!pending}
      >
        {pending ? <Loader2 className="animate-spin" /> : null}
        {returning ? "Log in" : "Create account"}
      </Button>
      {returning && error ? (
        <p className="mt-4 text-center text-[13px] text-muted-foreground">
          Can’t remember?{" "}
          <Link
            href={resetHref}
            className="font-semibold text-foreground hover:underline"
          >
            Get a reset link
          </Link>
        </p>
      ) : null}
    </form>
  );
}
