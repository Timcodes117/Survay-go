"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { SettingsCard } from "@/components/account/parts";
import { GoogleGlyph } from "@/components/dashboard/new-form";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoad } from "@/hooks/use-load";
import { api, errorMessage } from "@/lib/services";
import type { GoogleConnection } from "@/lib/services/imports";
import { cn } from "@/lib/utils";

const loadConnection = async () => ({
  google: await api.imports.getGoogleConnection(),
});

export function ConnectionsSection() {
  const { data, setData, error: loadError } = useLoad(loadConnection);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<GoogleConnection | null>) => {
    setBusy(true);
    setError(null);
    try {
      setData({ google: await action() });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const connect = () => run(() => api.imports.connectGoogle());

  const google = data?.google;
  const state = !google
    ? "off"
    : google.expired
      ? "expired"
      : ("connected" as const);

  return (
    <SettingsCard
      title="Connected accounts"
      description="Survay Go only reads the forms you pick."
    >
      <div
        className={cn(
          "mt-4 flex flex-wrap items-center gap-3.5 rounded-[14px] p-3.5",
          state === "expired" ? "bg-warn-soft" : "bg-muted",
        )}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card">
          <GoogleGlyph className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            Google Forms
            {!data ? null : state === "connected" ? (
              <Chip tone="live">Connected</Chip>
            ) : state === "expired" ? (
              <Chip tone="warn" className="bg-card">
                Expired
              </Chip>
            ) : (
              <Chip className="bg-surface-2">Not connected</Chip>
            )}
          </p>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
            {state === "expired"
              ? `${google?.email} needs to sign in again`
              : google
                ? `${google.email} · used to import forms`
                : "Used to import forms you already have"}
          </p>
        </div>
        {!data && !loadError ? (
          <Skeleton className="h-[30px] w-20" />
        ) : (
          <Button
            variant={state === "connected" ? "outline" : "dark"}
            size="sm"
            disabled={busy}
            onClick={() =>
              void (state === "connected"
                ? run(async () => {
                    await api.imports.disconnectGoogle();
                    return null;
                  })
                : connect())
            }
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            {state === "connected"
              ? "Disconnect"
              : state === "expired"
                ? "Reconnect"
                : "Connect"}
          </Button>
        )}
      </div>
      <FieldError>{error ?? loadError}</FieldError>
    </SettingsCard>
  );
}
