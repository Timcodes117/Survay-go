"use client";

import {
  ArrowUp,
  Check,
  Keyboard,
  Loader2,
  Mic,
  Square,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useApp } from "@/contexts/app";
import { useChat } from "@/contexts/chat";
import { useFormWorkspace } from "@/contexts/form-workspace";
import { type PlannerMode, usePlanner } from "@/contexts/planner";
import {
  speak,
  speechInputSupported,
  stopSpeaking,
  useSpeechInput,
} from "@/hooks/use-speech";
import {
  type FormPlan,
  type PlanMessage,
  type PlanSample,
  planQuestionCount,
} from "@/lib/services/planner";
import { cn } from "@/lib/utils";

const STARTERS = [
  "A feedback survey for customers after they visit our store",
  "Registration for a two-day workshop",
  "A job application for a designer role",
];

const planSummary = (plan: FormPlan) => {
  const q = planQuestionCount(plan);
  return `${plan.pages.length} page${plan.pages.length === 1 ? "" : "s"} · ${q} question${q === 1 ? "" : "s"}`;
};

function ModeSwitch({
  mode,
  onChange,
}: {
  mode: PlannerMode;
  onChange: (mode: PlannerMode) => void;
}) {
  return (
    <div className="flex rounded-full bg-muted p-1 text-sm">
      {(
        [
          ["voice", "Voice", Mic],
          ["type", "Type", Keyboard],
        ] as const
      ).map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          aria-pressed={mode === value}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition-colors",
            mode === value
              ? "bg-background shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}

function SampleCards({
  message,
  onPick,
}: {
  message: PlanMessage;
  onPick: (sample: PlanSample) => void;
}) {
  if (!message.samples?.length) return null;
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-3">
      {message.samples.map((sample) => {
        const picked = message.pickedSampleId === sample.id;
        return (
          <div
            key={sample.id}
            className={cn(
              "flex flex-col rounded-2xl p-4 transition-colors",
              picked ? "bg-foreground/10" : "bg-muted",
            )}
          >
            <div className="mb-3 space-y-1.5" aria-hidden>
              {sample.plan.pages.slice(0, 3).map((page) => (
                <div
                  key={page.title}
                  className="h-2 rounded-full bg-foreground/15"
                  style={{
                    width: `${Math.min(100, 30 + page.fields.length * 12)}%`,
                  }}
                />
              ))}
            </div>
            <p className="text-sm font-semibold">{sample.name}</p>
            <p className="text-xs text-muted-foreground">
              {planSummary(sample.plan)}
            </p>
            <button
              type="button"
              onClick={() => onPick(sample)}
              disabled={picked}
              className={cn(
                "mt-3 inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                picked
                  ? "bg-foreground text-background"
                  : "bg-background hover:bg-background/70",
              )}
            >
              {picked ? (
                <>
                  <Check className="size-3.5" /> Picked
                </>
              ) : (
                "Use this"
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function Conversation({
  messages,
  thinking,
  onPick,
}: {
  messages: PlanMessage[];
  thinking: boolean;
  onPick: (messageId: string, sample: PlanSample) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const count = messages.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on new messages
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count, thinking]);

  return (
    <div className="space-y-5">
      {messages.map((m) =>
        m.role === "user" ? (
          <div key={m.id} className="flex justify-end">
            <p className="max-w-[80%] rounded-2xl bg-muted px-4 py-2.5 text-[15px]">
              {m.text}
            </p>
          </div>
        ) : (
          <div key={m.id}>
            <div className="text-[15px] leading-7 [&_strong]:font-semibold">
              <ReactMarkdown>{m.text}</ReactMarkdown>
            </div>
            <SampleCards message={m} onPick={(s) => onPick(m.id, s)} />
          </div>
        ),
      )}
      {thinking ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Thinking…
        </p>
      ) : null}
      <div ref={endRef} />
    </div>
  );
}

function PlanSoFar({ plan }: { plan: FormPlan | null }) {
  return (
    <aside className="hidden w-72 shrink-0 flex-col rounded-2xl bg-muted/70 p-5 md:flex">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Plan so far
      </p>
      {plan ? (
        <div className="mt-3 min-h-0 flex-1 space-y-4 overflow-y-auto">
          <div>
            <p className="font-semibold">{plan.title}</p>
            <p className="text-xs text-muted-foreground">{planSummary(plan)}</p>
          </div>
          <ol className="space-y-3">
            {plan.pages.map((page, index) => (
              <li key={`${page.title}-${index}`} className="text-sm">
                <p className="font-medium">
                  {index + 1}. {page.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {page.fields.map((x) => x.title).join(", ")}
                </p>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Describe the form you need. The plan fills in here as you talk, and
          nothing is built until you say so.
        </p>
      )}
    </aside>
  );
}

function VoiceDock({
  onSend,
  disabled,
}: {
  onSend: (text: string) => void;
  disabled: boolean;
}) {
  const setMode = usePlanner((s) => s.setMode);
  const { supported, listening, transcript, error, start, stop } =
    useSpeechInput(onSend);

  if (!supported) {
    return (
      <div className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
        <p>Voice input isn&apos;t available in this browser.</p>
        <button
          type="button"
          onClick={() => setMode("type")}
          className="rounded-full bg-muted px-4 py-1.5 font-medium text-foreground hover:bg-foreground/10"
        >
          Type instead
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => {
          stopSpeaking();
          if (listening) stop();
          else start();
        }}
        disabled={disabled && !listening}
        aria-label={listening ? "Stop listening" : "Start talking"}
        className={cn(
          "relative flex size-16 items-center justify-center rounded-full transition-colors disabled:opacity-50",
          listening
            ? "bg-foreground text-background"
            : "bg-muted hover:bg-foreground/10",
        )}
      >
        {listening ? (
          <span className="absolute inset-0 animate-ping rounded-full bg-foreground/20" />
        ) : null}
        {listening ? <Square className="size-5" /> : <Mic className="size-6" />}
      </button>
      <p className="min-h-5 max-w-lg text-center text-sm text-muted-foreground">
        {error
          ? error
          : listening
            ? transcript
              ? `“${transcript}”`
              : "Listening…"
            : "Tap to talk"}
      </p>
    </div>
  );
}

function TypeDock({
  onSend,
  disabled,
}: {
  onSend: (text: string) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);

  const submit = () => {
    if (!text.trim() || disabled) return;
    onSend(text);
    setText("");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="w-full max-w-2xl">
      <div className="flex items-end gap-2 rounded-2xl bg-muted p-2 pl-4">
        <label htmlFor="planner-input" className="sr-only">
          Message
        </label>
        <textarea
          ref={ref}
          id="planner-input"
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Describe your form, or answer the question above…"
          className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2 text-[15px] outline-none field-sizing-content placeholder:text-muted-foreground"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !text.trim()}
          aria-label="Send"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-foreground text-background transition-opacity disabled:opacity-40"
        >
          <ArrowUp className="size-4" />
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Enter to send · Shift + Enter for a new line
      </p>
    </div>
  );
}

function PlanReady({ plan }: { plan: FormPlan }) {
  const { keepTalking, startBuild } = usePlanner();
  const lastBuildPageIds = usePlanner((s) => s.lastBuildPageIds);
  const { meta, rename, formId } = useFormWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const existing = useApp((s) =>
    s.formPages.reduce((sum, page) => sum + page.elements.length, 0),
  );
  // Pages from an earlier AI build that are still on the canvas.
  const lastBuildPages = useApp(
    (s) => s.formPages.filter((p) => lastBuildPageIds.includes(p.id)).length,
  );
  const otherPages = useApp(
    (s) =>
      s.formPages.filter(
        (p) => !lastBuildPageIds.includes(p.id) && p.elements.length > 0,
      ).length,
  );
  const rebuild = lastBuildPages > 0;
  // A fresh form (starter heading + one question) or an earlier AI build is
  // replaced by default.
  const [replace, setReplace] = useState(rebuild || existing <= 2);

  const begin = () => {
    if (!meta?.title || /^untitled form$/i.test(meta.title.trim())) {
      void rename(plan.title).catch(() => undefined);
    }
    // The build happens on the canvas, so show it.
    if (!pathname.endsWith("/editor")) {
      router.push(`/dashboard/${formId}/editor`);
    }
    startBuild({
      replace:
        !replace || existing === 0 ? "none" : rebuild ? "lastBuild" : "all",
    });
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-8 sm:px-10">
        <h3 className="text-2xl font-semibold tracking-tight">
          Here&apos;s what I&apos;ll build
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {plan.title} · {planSummary(plan)}
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {plan.pages.map((page, index) => (
            <section
              key={`${page.title}-${index}`}
              className="rounded-2xl bg-muted/70 p-5"
            >
              <p className="text-xs text-muted-foreground">Page {index + 1}</p>
              <p className="font-semibold">{page.title}</p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {page.fields.map((x, i) => (
                  <li key={`${x.title}-${i}`} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/40" />
                    <span>
                      {x.title}
                      {x.required ? null : (
                        <span className="text-muted-foreground">
                          {" "}
                          · optional
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <footer className="flex flex-col items-center gap-2 border-t border-border/70 px-6 py-5">
        {existing > 0 ? (
          <label className="mb-1 flex cursor-pointer items-start gap-2 text-left text-sm sm:items-center">
            <input
              type="checkbox"
              checked={replace}
              onChange={(e) => setReplace(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-foreground sm:mt-0"
            />
            {rebuild
              ? `Replace the ${lastBuildPages} page${lastBuildPages === 1 ? "" : "s"} from the last build${otherPages > 0 ? ", keep your other pages" : ""}. Undo brings them back.`
              : `Replace what's on the canvas now (${existing} element${existing === 1 ? "" : "s"}). Undo brings it back.`}
          </label>
        ) : null}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={keepTalking}
            className="rounded-full bg-muted px-5 py-2.5 text-sm font-semibold hover:bg-foreground/10"
          >
            Keep talking
          </button>
          <button
            type="button"
            onClick={begin}
            className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background hover:opacity-90"
          >
            Start building
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          The window shrinks into the side panel and builds live. You can pause
          or stop at any time.
        </p>
      </footer>
    </div>
  );
}

/** Wide floating window for planning a form with the assistant. */
export function PlanningWindow() {
  const {
    open,
    mode,
    phase,
    messages,
    plan,
    thinking,
    error,
    closeWindow,
    setMode,
    send,
    pickSample,
    finishPlanning,
  } = usePlanner();
  const credits = useChat((s) => s.credits);

  // Browsers without speech input (Firefox, some in-app browsers) start in Type.
  useEffect(() => {
    if (open && mode === "voice" && !speechInputSupported()) setMode("type");
  }, [open, mode, setMode]);

  // Read new assistant replies aloud in voice mode.
  const lastAssistant = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  const spokenRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open || mode !== "voice" || !lastAssistant) return;
    if (spokenRef.current === lastAssistant.id) return;
    spokenRef.current = lastAssistant.id;
    speak(lastAssistant.text);
  }, [open, mode, lastAssistant]);

  useEffect(() => {
    if (!open) stopSpeaking();
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && open) closeWindow();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeWindow]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/50 p-4 backdrop-blur-[2px] sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="planner-title"
        className="flex h-[min(760px,100%)] w-[min(1120px,100%)] flex-col overflow-hidden rounded-3xl bg-background shadow-2xl ring-1 ring-border/60 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeWindow}
              aria-label="Close"
              className="flex size-8 items-center justify-center rounded-full hover:bg-muted"
            >
              <X className="size-4" />
            </button>
            <h2 id="planner-title" className="font-semibold">
              Plan your form with AI
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {credits !== null ? (
              <span className="hidden text-xs text-muted-foreground sm:inline">
                AI Credits: {credits}
              </span>
            ) : null}
            {phase === "planning" ? (
              <ModeSwitch mode={mode} onChange={setMode} />
            ) : null}
          </div>
        </header>

        {phase === "ready" && plan ? (
          <PlanReady plan={plan} />
        ) : (
          <>
            <div className="flex min-h-0 flex-1 gap-6 px-5 pt-6 sm:px-8">
              <div className="min-h-0 flex-1 overflow-y-auto pb-6">
                {messages.length === 0 ? (
                  <div className="mx-auto flex h-full max-w-xl flex-col justify-center gap-5 text-center">
                    <div>
                      <p className="text-2xl font-semibold tracking-tight">
                        What are you building?
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Talk it through. I&apos;ll suggest a few starting points
                        and shape the plan with you. Nothing is built until you
                        press Done planning.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      {STARTERS.map((starter) => (
                        <button
                          key={starter}
                          type="button"
                          onClick={() => void send(starter)}
                          className="rounded-xl bg-muted px-4 py-3 text-left text-sm hover:bg-foreground/10"
                        >
                          {starter}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Conversation
                    messages={messages}
                    thinking={thinking}
                    onPick={pickSample}
                  />
                )}
                {error ? (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    {error}
                  </p>
                ) : null}
              </div>
              <PlanSoFar plan={plan} />
            </div>
            <footer className="flex items-center gap-4 border-t border-border/70 px-5 py-5 sm:px-8">
              <div className="flex min-w-0 flex-1 justify-center">
                {mode === "voice" ? (
                  <VoiceDock
                    onSend={(text) => void send(text)}
                    disabled={thinking}
                  />
                ) : (
                  <TypeDock
                    onSend={(text) => void send(text)}
                    disabled={thinking}
                  />
                )}
              </div>
              <button
                type="button"
                onClick={finishPlanning}
                disabled={!plan || thinking}
                className="hidden shrink-0 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-30 md:block"
              >
                Done planning
              </button>
            </footer>
            {plan ? (
              <div className="px-5 pb-4 md:hidden">
                <button
                  type="button"
                  onClick={finishPlanning}
                  disabled={thinking}
                  className="w-full rounded-full bg-foreground py-2.5 text-sm font-semibold text-background"
                >
                  Done planning
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
