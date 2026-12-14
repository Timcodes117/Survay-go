"use client";

import { Check, Loader2, Pause, Play, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/app";
import { usePlanner } from "@/contexts/planner";
import { cn } from "@/lib/utils";

/**
 * Phones and tablets: while the AI builds, the planner shrinks to this card
 * above the toolbar so the canvas stays in view. One progress segment per
 * planned page; the side panel still has the full build log.
 */
export function BuildProgressCard() {
  const phase = usePlanner((s) => s.phase);
  const plan = usePlanner((s) => s.plan);
  const step = usePlanner((s) => s.buildStep);
  const built = usePlanner((s) => s.built);
  const total = usePlanner((s) => s.total);
  const paused = usePlanner((s) => s.paused);
  const togglePause = usePlanner((s) => s.togglePause);
  const stopBuild = usePlanner((s) => s.stopBuild);
  const setPanelOpen = useApp((s) => s.setMobilePanelOpen);
  const [dismissed, setDismissed] = useState(false);

  const building = phase === "building";
  const done = phase === "done";
  // A new build brings the card back after it was closed.
  useEffect(() => {
    if (building) setDismissed(false);
  }, [building]);

  if (!plan || (!building && !done) || dismissed) return null;

  const pages = plan.pages.length;
  const current = step?.page ?? 1;

  return (
    <output
      aria-live="polite"
      className="absolute inset-x-3 block bottom-[100px] z-40 mx-auto max-w-md rounded-2xl border border-border bg-card p-3.5 shadow-pop lg:hidden"
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full",
            done
              ? "bg-success-soft text-success"
              : "bg-primary-soft text-primary-text",
          )}
        >
          {done ? (
            <Check className="size-4" />
          ) : paused ? (
            <Pause className="size-4" />
          ) : (
            <Loader2 className="size-4 animate-spin" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">
            {done
              ? "Form ready"
              : paused
                ? "Paused"
                : `Building page ${current} of ${pages}`}
          </p>
          <p className="truncate text-[13px] text-muted-foreground">
            {done
              ? `${built} of ${total} questions added`
              : step
                ? `${step.pageTitle}${step.field ? ` · adding ${step.field}` : ""}`
                : "Starting…"}
          </p>
        </div>
        {done ? (
          <>
            <Button
              size="sm"
              variant="secondary"
              className="rounded-full"
              onClick={() => setPanelOpen(true)}
            >
              Review
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-8 rounded-full"
              aria-label="Close"
              onClick={() => setDismissed(true)}
            >
              <X className="size-4" />
            </Button>
          </>
        ) : (
          <>
            <Button
              size="icon"
              variant="ghost"
              className="size-8 rounded-full"
              aria-label={paused ? "Resume building" : "Pause building"}
              onClick={togglePause}
            >
              {paused ? (
                <Play className="size-4" />
              ) : (
                <Pause className="size-4" />
              )}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="rounded-full"
              onClick={stopBuild}
            >
              Stop
            </Button>
          </>
        )}
      </div>
      <div
        className="mt-3 flex gap-1.5"
        role="progressbar"
        aria-label="Build progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={built}
      >
        {plan.pages.map((page, i) => (
          <span
            key={page.title}
            className={cn(
              "h-1 flex-1 rounded-full",
              done || i + 1 < current
                ? "bg-foreground"
                : i + 1 === current
                  ? "bg-primary"
                  : "bg-surface-2",
            )}
          />
        ))}
      </div>
    </output>
  );
}
