"use client";

import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/services";

/**
 * Landing-page CTAs point here: make a blank form and open it in the editor.
 * With ?plan=1 the editor opens the AI planner straight away.
 */
function CreateForm() {
  const router = useRouter();
  const plan = useSearchParams().get("plan") === "1";
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const create = async () => {
    setError(null);
    try {
      const form = await api.forms.create({ template: "blank" });
      router.replace(`/dashboard/${form.id}/editor${plan ? "?plan=1" : ""}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: run once on mount
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void create();
  }, []);

  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      {error ? (
        <div className="space-y-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button onClick={create}>Try again</Button>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Creating your form…
        </p>
      )}
    </div>
  );
}

export default function NewFormPage() {
  return (
    <Suspense fallback={null}>
      <CreateForm />
    </Suspense>
  );
}
