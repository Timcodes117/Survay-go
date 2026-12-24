"use client";

import { Loader2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { SettingRow, SettingsCard } from "@/components/account/parts";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth";
import { showToast } from "@/contexts/toast";
import { useLoad } from "@/hooks/use-load";
import { timeAgo } from "@/lib/format";
import { api, errorMessage } from "@/lib/services";

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{
    field: "current" | "next";
    text: string;
  } | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (next.length < 8) {
      setError({ field: "next", text: "Use at least 8 characters." });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.auth.changePassword(current, next);
      setCurrent("");
      setNext("");
      showToast("Password changed");
    } catch (err) {
      setError({ field: "current", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsCard title="Password">
      <form onSubmit={submit} noValidate>
        <div className="mt-[18px] grid items-start gap-4 sm:grid-cols-2">
          <Field
            label="Current password"
            error={error?.field === "current" ? error.text : null}
          >
            <Input
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
            />
          </Field>
          <Field
            label="New password"
            error={error?.field === "next" ? error.text : null}
          >
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={next}
              onChange={(event) => setNext(event.target.value)}
            />
          </Field>
        </div>
        <div className="mt-[18px] flex justify-end">
          <Button type="submit" disabled={!current || !next || saving}>
            {saving ? <Loader2 className="animate-spin" /> : null}
            Change password
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}

function SessionsCard() {
  const { data: sessions, error, reload } = useLoad(api.auth.listSessions);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await work();
      await reload();
      showToast(done);
    } catch (err) {
      showToast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsCard title="Where you’re signed in">
      <div className="mt-1.5">
        {sessions?.map((session) => (
          <SettingRow
            key={session.id}
            title={session.device}
            hint={`${session.client} · ${session.current ? "now" : timeAgo(session.lastActiveAt)}`}
          >
            {session.current ? (
              <Chip tone="live">Current</Chip>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() =>
                  void run(
                    () => api.auth.signOutSession(session.id),
                    `Signed out of ${session.device}`,
                  )
                }
              >
                Sign out
              </Button>
            )}
          </SettingRow>
        ))}
        {sessions || error ? null : <Skeleton className="mt-3 h-9" />}
        <FieldError>{error}</FieldError>
      </div>
      {sessions && sessions.length > 1 ? (
        <div className="mt-2 flex justify-end">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() =>
              void run(
                () => api.auth.signOutOtherSessions(),
                "Signed out everywhere else",
              )
            }
          >
            Sign out everywhere else
          </Button>
        </div>
      ) : null}
    </SettingsCard>
  );
}

export function SecuritySection() {
  const { user } = useAuth();
  return (
    <>
      {user?.provider === "google" ? (
        <SettingsCard
          title="Password"
          description="You sign in with Google, so there’s no password to change here."
        />
      ) : (
        <PasswordCard />
      )}
      <SessionsCard />
    </>
  );
}
