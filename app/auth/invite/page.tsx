"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  AuthHeading,
  EmailCard,
  MIN_PASSWORD,
  PasswordInput,
  PasswordStrength,
} from "@/components/auth/parts";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoad } from "@/hooks/use-load";
import { api, errorMessage } from "@/lib/services";

const tokenFromLocation = () =>
  new URLSearchParams(window.location.search).get("token") ?? "";

const ROLE_TEXT = {
  owner: "an owner, so you can do everything they can",
  editor: "an editor, so you can build and publish forms",
  viewer: "a viewer, so you can see forms and responses",
};

export default function InvitePage() {
  const router = useRouter();
  const load = useCallback(() => api.people.getInvite(tokenFromLocation()), []);
  const { data: invite, error: loadError } = useLoad(load);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (invite) setName(invite.name);
  }, [invite]);

  if (loadError) {
    return (
      <EmptyState
        titleAs="h1"
        illustration="link-expired"
        title={<span className="text-[30px]">This invite has expired</span>}
        actions={
          <Button variant="dark" size="lg" asChild>
            <Link href="/auth/login">Go to sign in</Link>
          </Button>
        }
      >
        It may have been used or withdrawn. Ask the person who invited you for a
        new one.
      </EmptyState>
    );
  }
  if (!invite) {
    return (
      <div aria-busy="true">
        <Skeleton className="size-[52px] rounded-full" />
        <Skeleton className="mt-6 h-9 w-4/5" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-6 h-12" />
      </div>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.people.acceptInvite(tokenFromLocation(), { name, password });
      router.replace("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col">
      <div className="mb-[22px] flex">
        <PersonAvatar
          name={invite.inviterName}
          you
          className="size-[52px] text-[17px]"
        />
        <PersonAvatar
          name={name || invite.email}
          id={invite.email}
          className="-ml-2.5 size-[52px] text-[17px] ring-3 ring-background"
        />
      </div>
      <AuthHeading
        title={`${invite.inviterName.split(" ")[0]} invited you to their workspace`}
      >
        You’ll join as {ROLE_TEXT[invite.role]}.
      </AuthHeading>
      <EmailCard email={invite.email} />
      <Field label="Your name" className="mt-[22px]">
        <Input
          autoFocus
          autoComplete="name"
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Field label="Choose a password" error={error} className="mt-[18px]">
        <PasswordInput
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(null);
          }}
        />
      </Field>
      <PasswordStrength value={password} />
      <Button
        type="submit"
        variant="dark"
        size="lg"
        className="mt-[22px] rounded-xl max-sm:h-[50px]"
        disabled={busy || !name.trim() || password.length < MIN_PASSWORD}
      >
        {busy ? <Loader2 className="animate-spin" /> : null}
        Join workspace
      </Button>
      <p className="mt-4 text-center text-[13px] text-muted-foreground">
        Not expecting this? You can ignore it.
      </p>
    </form>
  );
}
