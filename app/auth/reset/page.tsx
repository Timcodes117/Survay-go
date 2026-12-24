"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import {
  AuthHeading,
  MIN_PASSWORD,
  PasswordInput,
  PasswordStrength,
} from "@/components/auth/parts";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { api, errorMessage, ServiceError } from "@/lib/services";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (again !== password) {
      setError("These two don’t match. Type the new password again.");
      return;
    }
    const token = new URLSearchParams(window.location.search).get("token");
    setBusy(true);
    setError(null);
    try {
      await api.auth.resetPassword(token ?? "", password);
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ServiceError && err.code === "not_found") {
        setExpired(true);
      } else {
        setError(errorMessage(err));
      }
      setBusy(false);
    }
  };

  if (expired) {
    return (
      <EmptyState
        titleAs="h1"
        illustration="link-expired"
        title={<span className="text-[30px]">This link has expired</span>}
        actions={
          <>
            <Button variant="dark" size="lg" asChild>
              <Link href="/auth/forgot">Send a new link</Link>
            </Button>
            <Button variant="ghost" size="lg" asChild>
              <Link href="/auth/login">Back to sign in</Link>
            </Button>
          </>
        }
      >
        Reset links work once, for one hour. Ask for a fresh one and use the
        newest email.
      </EmptyState>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col">
      <AuthHeading title="Choose a new password">
        You’ll be signed out everywhere else.
      </AuthHeading>
      <Field label="New password" className="mt-6">
        <PasswordInput
          autoFocus
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <PasswordStrength value={password} />
      <Field label="Type it again" error={error} className="mt-[18px]">
        <PasswordInput
          autoComplete="new-password"
          value={again}
          onChange={(event) => {
            setAgain(event.target.value);
            setError(null);
          }}
        />
      </Field>
      <Button
        type="submit"
        variant="dark"
        size="lg"
        className="mt-[22px] rounded-xl max-sm:h-[50px]"
        disabled={busy || password.length < MIN_PASSWORD || !again}
      >
        {busy ? <Loader2 className="animate-spin" /> : null}
        Save and log in
      </Button>
    </form>
  );
}
