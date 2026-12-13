"use client";

import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  AuthError,
  GoogleButton,
  nextFromLocation,
} from "@/components/auth/google-button";
import { useAuth } from "@/contexts/auth";
import { api, errorMessage } from "@/lib/services";

type Step = "email" | "password" | "create";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "w-full rounded-xl border-0 bg-muted px-4 py-3 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/40";

const primaryClass =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60";

/**
 * One sign-in screen for everyone: Google, or email first. After the email
 * step it asks for a password (existing account) or a name and a new
 * password (new account), so there is no separate sign-up page to find.
 */
export function SignInFlow({
  headline = "Build surveys your team actually wants to fill out.",
}: {
  headline?: string;
}) {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const focusRef = useRef<HTMLInputElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refocus on each step
  useEffect(() => {
    focusRef.current?.focus();
  }, [step]);

  const run = async (
    kind: "email" | "google",
    action: () => Promise<unknown>,
    { redirect = true } = {},
  ) => {
    setError(null);
    setPending(kind);
    try {
      await action();
      if (redirect) router.replace(nextFromLocation());
      else setPending(null);
    } catch (err) {
      setError(errorMessage(err));
      setPending(null);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (step === "email") {
      if (!EMAIL_RE.test(email.trim())) {
        setError("Enter a valid email address.");
        return;
      }
      void run(
        "email",
        async () => {
          const { exists, hasPassword } = await api.auth.lookupEmail(email);
          if (exists && !hasPassword) {
            throw new Error(
              "This email signs in with Google. Use Continue with Google.",
            );
          }
          setPassword("");
          setStep(exists ? "password" : "create");
        },
        { redirect: false },
      );
      return;
    }
    if (step === "create" && !name.trim()) {
      setError("Enter your name.");
      return;
    }
    if (step === "create" && password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    void run("email", () =>
      step === "password"
        ? signIn(email, password)
        : signUp({ name, email, password }),
    );
  };

  const back = () => {
    setError(null);
    setStep("email");
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-3xl">
        {step === "email"
          ? headline
          : step === "password"
            ? "Welcome back"
            : "Create your account"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {step === "email"
          ? "Design, publish and iterate on forms with a visual builder and AI assistance."
          : step === "password"
            ? "Enter your password to continue."
            : "Just your name and a password. It takes a few seconds."}
      </p>

      <div className="mt-8 space-y-4">
        {step === "email" ? (
          <>
            <GoogleButton
              onClick={() => run("google", signInWithGoogle)}
              loading={pending === "google"}
              disabled={pending !== null}
            />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              OR
              <span className="h-px flex-1 bg-border" />
            </div>
          </>
        ) : (
          <p className="flex items-center justify-between gap-2 rounded-xl bg-muted px-4 py-3 text-sm">
            <span className="truncate">
              <span className="text-muted-foreground">Continuing as </span>
              {email.trim().toLowerCase()}
            </span>
            <button
              type="button"
              onClick={back}
              className="inline-flex shrink-0 items-center gap-1 font-medium underline-offset-2 hover:underline"
            >
              <ArrowLeft className="size-3.5" />
              Change
            </button>
          </p>
        )}

        <form className="space-y-3" onSubmit={onSubmit} noValidate>
          <AuthError message={error} />
          {step === "email" ? (
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <input
                ref={focusRef}
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          ) : null}
          {step === "create" ? (
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-sm font-medium">
                Your name
              </label>
              <input
                ref={focusRef}
                id="name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
          ) : null}
          {step !== "email" ? (
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium">
                {step === "create" ? "Create a password" : "Password"}
              </label>
              <div className="relative">
                <input
                  ref={step === "password" ? focusRef : undefined}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    step === "create" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-3 my-auto h-fit rounded px-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {step === "create" ? (
                <p className="text-xs text-muted-foreground">
                  At least 8 characters.
                </p>
              ) : null}
            </div>
          ) : null}
          <button
            type="submit"
            disabled={pending !== null}
            className={primaryClass}
          >
            {pending === "email" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            {step === "email"
              ? "Continue with email"
              : step === "password"
                ? "Log in"
                : "Create account"}
          </button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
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
      </div>
    </div>
  );
}
