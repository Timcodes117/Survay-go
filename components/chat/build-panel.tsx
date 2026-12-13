"use client";

import { Check, Loader2, Pause, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePlanner } from "@/contexts/planner";

/**
 * Side panel shown while the planned form is built on the canvas, so the
 * user can sit back and watch, pause, stop, or say a change.
 */
export default function BuildPanel() {
  const {
    phase,
    built,
    total,
    log,
    paused,
    plan,
    togglePause,
    stopBuild,
    openWindow,
    send,
    backToAssistant,
  } = usePlanner();
  const [change, setChange] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const done = phase === "done";
  const percent = total ? Math.round((built / total) * 100) : 0;

  const logCount = log.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: follow the log
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [logCount]);

  const submitChange = () => {
    const text = change.trim();
    if (!text) return;
    setChange("");
    // Changes go back through planning; the window reopens with the reply.
    stopBuild();
    openWindow("type");
    void send(text);
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <header className="space-y-3 border-b border-border/70 p-5">
        <div>
          <p className="font-semibold">
            {done ? "Your form is ready" : "Building your form"}
          </p>
          <p className="text-xs text-muted-foreground">
            {done
              ? `Built ${built} of ${total} questions${plan ? ` for ${plan.title}` : ""}.`
              : paused
                ? "Paused. Resume when you're ready."
                : "Sit back, or say a change below."}
          </p>
        </div>
        <div className="space-y-1">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Build progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={built}
          >
            <div
              className="h-full rounded-full bg-foreground transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {built} of {total} questions
          </p>
        </div>
      </header>

      <ol className="min-h-0 flex-1 space-y-2 overflow-y-auto p-5 text-sm">
        {log.map((entry) => (
          <li key={entry.id} className="flex items-center gap-2.5">
            {entry.done ? (
              <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                <Check className="size-2.5" strokeWidth={3} />
              </span>
            ) : (
              <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
            )}
            <span className={entry.done ? "" : "text-muted-foreground"}>
              {entry.done ? entry.text : `Adding ${entry.text}…`}
            </span>
          </li>
        ))}
        <div ref={endRef} />
      </ol>

      <footer className="space-y-3 border-t border-border/70 p-4">
        {done ? (
          <button
            type="button"
            onClick={backToAssistant}
            className="w-full rounded-full bg-foreground py-2 text-sm font-semibold text-background hover:opacity-90"
          >
            Back to the assistant
          </button>
        ) : (
          <>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                submitChange();
              }}
            >
              <label htmlFor="build-change" className="sr-only">
                Change
              </label>
              <input
                id="build-change"
                value={change}
                onChange={(e) => setChange(e.target.value)}
                placeholder="Say or type a change…"
                className="w-full rounded-xl bg-muted px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40"
              />
            </form>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-muted py-2 text-sm font-medium hover:bg-foreground/10"
              >
                {paused ? (
                  <Play className="size-3.5" />
                ) : (
                  <Pause className="size-3.5" />
                )}
                {paused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={stopBuild}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-muted py-2 text-sm font-medium hover:bg-foreground/10"
              >
                <Square className="size-3.5" />
                Stop, keep it
              </button>
            </div>
          </>
        )}
      </footer>
    </div>
  );
}
