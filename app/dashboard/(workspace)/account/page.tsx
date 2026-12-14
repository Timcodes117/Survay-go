"use client";

import { Check, Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { GoogleFormsGlyph } from "@/components/import/google-import-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth";
import { api, errorMessage } from "@/lib/services";
import type { GoogleConnection } from "@/lib/services/imports";

function ConnectedAccounts() {
  const [connection, setConnection] = useState<
    GoogleConnection | null | undefined
  >(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.imports
      .getGoogleConnection()
      .then(setConnection, () => setConnection(null));
  }, []);

  const run = async (action: () => Promise<GoogleConnection | null>) => {
    setBusy(true);
    setError(null);
    try {
      setConnection(await action());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border bg-card p-6">
      <h2 className="text-lg font-semibold">Connected accounts</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Used to import forms you already have. Survay Go only reads the forms
        you pick.
      </p>
      <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-muted/50 p-3">
        <div className="flex min-w-0 items-center gap-3">
          <GoogleFormsGlyph className="size-10" />
          <div className="min-w-0">
            <p className="text-sm font-medium">Google Forms</p>
            <p className="truncate text-xs text-muted-foreground">
              {connection === undefined
                ? "Checking…"
                : connection
                  ? `Connected as ${connection.email}`
                  : "Not connected"}
            </p>
          </div>
        </div>
        {connection === undefined ? null : connection ? (
          <Button
            variant="outline"
            className="rounded-full"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api.imports.disconnectGoogle();
                return null;
              })
            }
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            Disconnect
          </Button>
        ) : (
          <Button
            variant="outline"
            className="rounded-full"
            disabled={busy}
            onClick={() => run(() => api.imports.connectGoogle())}
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            Connect
          </Button>
        )}
      </div>
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

export default function AccountPage() {
  const { user, updateProfile, signOut } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    api.ai.getCredits().then(setCredits, () => undefined);
  }, []);

  if (!user) return null;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Your name can't be empty.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ name });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 p-4 sm:p-6">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Account Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your account settings and preferences.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-5 rounded-xl border bg-card p-6"
        >
          <div className="flex items-center gap-4">
            <Avatar className="size-14 rounded-xl">
              <AvatarFallback className="rounded-xl text-lg">
                {user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-lg font-semibold">Profile Information</h2>
              <p className="text-sm text-muted-foreground">
                Signed in with{" "}
                {user.provider === "google" ? "Google" : "email and password"} ·
                member since {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="account-name">Full name</Label>
              <Input
                id="account-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-email">Email</Label>
              <Input id="account-email" value={user.email} disabled />
            </div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex justify-end">
            <Button
              type="submit"
              className="rounded-full !text-white"
              disabled={saving || name.trim() === user.name}
            >
              {saving ? (
                <Loader2 className="animate-spin" />
              ) : saved ? (
                <Check />
              ) : null}
              {saved ? "Saved" : "Save changes"}
            </Button>
          </div>
        </form>

        <div className="rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Plan & AI credits</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Free plan · {credits ?? "–"} AI credits left. Each assistant message
            uses one credit.
          </p>
        </div>

        <ConnectedAccounts />

        <div className="flex items-center justify-between rounded-xl border bg-card p-6">
          <div>
            <h2 className="text-lg font-semibold">Sign out</h2>
            <p className="text-sm text-muted-foreground">
              End your session on this device.
            </p>
          </div>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={async () => {
              await signOut();
              router.replace("/auth/login");
            }}
          >
            <LogOut size={14} /> Log out
          </Button>
        </div>
      </div>
    </div>
  );
}
