"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  ClipboardList,
  Info,
  Link2,
  Loader2,
  RotateCw,
  Search,
  ShieldCheck,
  Sparkles,
  Undo2,
  Wand2,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AuthError, GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ELEMENT_ICON_BY_TYPE } from "@/lib/form/element-icons";
import {
  buildImportPages,
  countImportedQuestions,
  defaultSelection,
  type ImportDraft,
  type ImportItem,
  type ImportItemStatus,
  type ImportSelection,
  mapGoogleForm,
  parseGoogleFormLink,
} from "@/lib/form/google-forms";
import { timeAgo } from "@/lib/format";
import { api, errorMessage, ServiceError } from "@/lib/services";
import type {
  GoogleConnection,
  GoogleFormListItem,
} from "@/lib/services/imports";
import type { FormPage } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Where imported pages go. */
export type ImportTarget =
  | {
      mode: "new";
      /** Called with the pages and title; returns once the form is created. */
      onCreate: (input: { title: string; pages: FormPage[] }) => Promise<void>;
    }
  | {
      mode: "into-form";
      pageCount: number;
      onImport: (pages: FormPage[], how: "append" | "replace") => void;
      onUndo: () => void;
    };

type Step = "connect" | "choose" | "loading" | "review" | "importing" | "done";

interface DoneSummary {
  questions: number;
  pages: number;
  skipped: number;
}

export function GoogleFormsGlyph({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
        className,
      )}
    >
      <ClipboardList className="size-1/2" />
    </span>
  );
}

const STATUS_META: Record<
  ImportItemStatus,
  { label: string; icon: typeof Check; className: string }
> = {
  ready: {
    label: "Ready",
    icon: Check,
    className:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  },
  adapted: {
    label: "Adapted",
    icon: Wand2,
    className: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  },
  attention: {
    label: "Needs a look",
    icon: AlertCircle,
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  unsupported: {
    label: "Can't import",
    icon: Ban,
    className: "bg-muted text-muted-foreground",
  },
};

function StatusPill({
  status,
  count,
}: {
  status: ImportItemStatus;
  count?: number;
}) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        meta.className,
      )}
    >
      <Icon className="size-3" />
      {count !== undefined ? `${count} ` : ""}
      {count !== undefined ? meta.label.toLowerCase() : meta.label}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

function ConnectStep({
  connecting,
  error,
  onConnect,
}: {
  connecting: boolean;
  error: string | null;
  onConnect: () => void;
}) {
  const points = [
    {
      icon: ClipboardList,
      text: "Questions, sections and descriptions come across.",
    },
    {
      icon: Sparkles,
      text: "Anything that doesn't fit is flagged before you import.",
    },
    {
      icon: ShieldCheck,
      text: "Your Google form and its responses are never changed.",
    },
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <GoogleFormsGlyph className="size-14" />
        <DialogHeader className="items-center text-center">
          <DialogTitle>Import from Google Forms</DialogTitle>
          <DialogDescription>
            Connect your Google account so Survay Go can read the forms you
            pick.
          </DialogDescription>
        </DialogHeader>
      </div>
      <ul className="space-y-2.5 rounded-xl bg-muted/60 p-4">
        {points.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-2.5 text-sm">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            {text}
          </li>
        ))}
      </ul>
      <AuthError message={error} />
      <GoogleButton
        onClick={onConnect}
        loading={connecting}
        disabled={connecting}
      />
      <p className="text-center text-xs text-muted-foreground">
        We only ask to view the forms you choose. Disconnect anytime in Account
        settings.
      </p>
    </div>
  );
}

function ChooseStep({
  connection,
  forms,
  formsError,
  fetchError,
  onRetryList,
  onSwitchAccount,
  onPick,
}: {
  connection: GoogleConnection;
  forms: GoogleFormListItem[] | null;
  formsError: string | null;
  fetchError: string | null;
  onRetryList: () => void;
  onSwitchAccount: () => void;
  onPick: (formId: string, title?: string) => void;
}) {
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const submitLink = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseGoogleFormLink(link);
    if (!parsed.ok) {
      setLinkError(parsed.message);
      return;
    }
    setLinkError(null);
    onPick(parsed.formId);
  };

  const needle = query.trim().toLowerCase();
  const visible = forms?.filter(
    (f) => !needle || f.title.toLowerCase().includes(needle),
  );

  return (
    <div className="space-y-5">
      <DialogHeader>
        <DialogTitle>Choose a Google form</DialogTitle>
        <DialogDescription>
          Paste a link or pick one of your forms. You'll review everything
          before it's added.
        </DialogDescription>
      </DialogHeader>

      <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-sm font-semibold">
            {connection.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{connection.email}</p>
            <p className="text-xs text-muted-foreground">
              Google account connected
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full"
          onClick={onSwitchAccount}
        >
          Switch
        </Button>
      </div>

      {fetchError ? <AuthError message={fetchError} /> : null}

      <form onSubmit={submitLink} className="space-y-2">
        <Label htmlFor="google-form-link">Paste a form link</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="google-form-link"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                if (linkError) setLinkError(null);
              }}
              placeholder="https://docs.google.com/forms/d/…/edit"
              className="pl-9"
              aria-invalid={!!linkError}
              aria-describedby="google-form-link-help"
            />
          </div>
          <Button
            type="submit"
            className="rounded-full !text-white"
            disabled={!link.trim()}
          >
            Continue
          </Button>
        </div>
        <p
          id="google-form-link-help"
          className={cn(
            "text-xs",
            linkError ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {linkError ??
            "Copy it from the Google Forms editor. It ends in /edit."}
        </p>
      </form>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <div className="h-px flex-1 bg-border" />
        or pick one of your forms
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="space-y-2">
        {forms && forms.length > 4 ? (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your forms"
              aria-label="Search your Google forms"
              className="pl-9"
            />
          </div>
        ) : null}
        <div className="max-h-64 space-y-1 overflow-y-auto">
          {formsError ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
              <p>{formsError}</p>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={onRetryList}
              >
                <RotateCw size={14} /> Try again
              </Button>
            </div>
          ) : !visible ? (
            Array.from({ length: 3 }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
              <div key={i} className="flex items-center gap-3 p-2">
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))
          ) : visible.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {needle
                ? `No forms match “${query}”.`
                : "No forms in this Google account yet."}
            </p>
          ) : (
            visible.map((form) => (
              <button
                key={form.formId}
                type="button"
                onClick={() => onPick(form.formId, form.title)}
                className="group flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <GoogleFormsGlyph className="size-9 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium group-hover:font-semibold">
                    {form.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {form.questionCount} question
                    {form.questionCount === 1 ? "" : "s"} · edited{" "}
                    {timeAgo(form.updatedAt)}
                  </p>
                </div>
                <ArrowRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            ))
          )}
        </div>
        {api.imports.isDemo ? (
          <p className="text-xs text-muted-foreground">
            Demo: these are sample forms until Google sign-in is wired to the
            backend. Any form link opens a sample too.
          </p>
        ) : null}
      </div>
    </div>
  );
}

function ItemRow({
  item,
  choice,
  onChange,
}: {
  item: ImportItem;
  choice: string | null;
  onChange: (choice: string | null) => void;
}) {
  const included = choice !== null;
  const conversion =
    item.conversions.find((c) => c.id === choice) ?? item.conversions[0];
  const Icon = conversion ? ELEMENT_ICON_BY_TYPE[conversion.fieldType] : Ban;
  const disabled = item.conversions.length === 0;
  const checkboxId = `import-item-${item.key}`;

  return (
    <div
      className={cn(
        "flex gap-3 rounded-lg px-2 py-2.5",
        item.status === "attention" &&
          included &&
          "bg-amber-50 dark:bg-amber-950/30",
        !included && "opacity-60",
      )}
    >
      <input
        id={checkboxId}
        type="checkbox"
        className="mt-1 size-4 shrink-0 accent-foreground"
        checked={included}
        disabled={disabled}
        onChange={(e) =>
          onChange(e.target.checked ? (item.conversions[0]?.id ?? null) : null)
        }
        aria-label={`Import “${item.title}”`}
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <label
            htmlFor={checkboxId}
            className="min-w-0 flex-1 truncate text-sm font-medium"
          >
            {item.title}
          </label>
          {item.status !== "ready" ? <StatusPill status={item.status} /> : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span>{item.sourceType}</span>
          <ArrowRight className="size-3" />
          {item.conversions.length > 1 && included ? (
            <Select
              value={choice ?? undefined}
              onValueChange={(value) => onChange(value)}
            >
              <SelectTrigger
                size="sm"
                className="h-7 data-[size=sm]:h-7 gap-1.5 rounded-full border-none bg-muted px-2.5 text-xs font-semibold text-foreground shadow-none"
                aria-label={`Import “${item.title}” as`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {item.conversions.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-semibold text-foreground">
              <Icon className="size-3" />
              {disabled ? "Skipped" : conversion?.label}
            </span>
          )}
        </div>
        {item.notes.map((note) => (
          <p key={note} className="text-xs text-muted-foreground">
            {note}
          </p>
        ))}
      </div>
    </div>
  );
}

function ReviewStep({
  draft,
  target,
  title,
  setTitle,
  selection,
  setSelection,
  addEmail,
  setAddEmail,
  how,
  setHow,
}: {
  draft: ImportDraft;
  target: ImportTarget;
  title: string;
  setTitle: (title: string) => void;
  selection: ImportSelection;
  setSelection: (next: ImportSelection) => void;
  addEmail: boolean;
  setAddEmail: (value: boolean) => void;
  how: "append" | "replace";
  setHow: (value: "append" | "replace") => void;
}) {
  const [filter, setFilter] = useState<"all" | "attention">("all");
  const counts = useMemo(() => {
    const c: Record<ImportItemStatus, number> = {
      ready: 0,
      adapted: 0,
      attention: 0,
      unsupported: 0,
    };
    for (const item of draft.items) c[item.status] += 1;
    return c;
  }, [draft]);
  const needsLook = counts.attention + counts.unsupported;
  const visible = draft.items.filter(
    (item) =>
      filter === "all" ||
      item.status === "attention" ||
      item.status === "unsupported",
  );

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Review the import</DialogTitle>
        <DialogDescription>
          Check how each item comes across. Nothing is saved until you import.
        </DialogDescription>
      </DialogHeader>

      {target.mode === "new" ? (
        <div className="space-y-1.5">
          <Label htmlFor="import-title">Form name</Label>
          <Input
            id="import-title"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(
            [
              [
                "append",
                "Add as new pages",
                `After your ${target.pageCount} current page${target.pageCount === 1 ? "" : "s"}`,
              ],
              [
                "replace",
                "Replace this form",
                "Swap out every page. You can undo.",
              ],
            ] as const
          ).map(([value, label, hint]) => (
            <label
              key={value}
              className={cn(
                "cursor-pointer rounded-xl px-3 py-2.5 text-left transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                how === value ? "bg-muted" : "hover:bg-muted/50",
              )}
            >
              <input
                type="radio"
                name="import-placement"
                value={value}
                checked={how === value}
                onChange={() => setHow(value)}
                className="sr-only"
              />
              <span
                className={cn(
                  "block text-sm",
                  how === value ? "font-semibold" : "font-medium",
                )}
              >
                {label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {hint}
              </span>
            </label>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {(["ready", "adapted", "attention", "unsupported"] as const).map(
          (status) =>
            counts[status] ? (
              <StatusPill key={status} status={status} count={counts[status]} />
            ) : null,
        )}
      </div>

      {draft.formNotes.length || draft.collectsEmail ? (
        <div className="space-y-2 rounded-xl bg-muted/60 p-3 text-xs">
          {draft.formNotes.map((note) => (
            <p
              key={note}
              className="flex items-start gap-2 text-muted-foreground"
            >
              <Info className="mt-px size-3.5 shrink-0" />
              {note}
            </p>
          ))}
          {draft.collectsEmail ? (
            <label className="flex items-start gap-2 font-medium">
              <input
                type="checkbox"
                className="mt-px size-3.5 accent-foreground"
                checked={addEmail}
                onChange={(e) => setAddEmail(e.target.checked)}
              />
              Google collected respondents' emails. Add an Email question at the
              start.
            </label>
          ) : null}
        </div>
      ) : null}

      {needsLook ? (
        <div
          className="flex gap-1 text-sm"
          role="tablist"
          aria-label="Filter items"
        >
          {(
            [
              ["all", `All items (${draft.items.length})`],
              ["attention", `Needs a look (${needsLook})`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "rounded-full px-3 py-1 transition-colors",
                filter === value
                  ? "bg-muted font-semibold"
                  : "text-muted-foreground hover:bg-muted/50",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="-mx-2 max-h-[38vh] min-h-0 overflow-y-auto px-2">
        {draft.sections.map((section, index) => {
          const items = visible.filter((item) => item.section === index);
          if (items.length === 0) return null;
          return (
            <section key={`${index}-${section.title}`} className="pb-2">
              <p className="sticky top-0 z-10 bg-background py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Page {index + 1} · {section.title}
              </p>
              {items.map((item) => (
                <ItemRow
                  key={item.key}
                  item={item}
                  choice={selection[item.key] ?? null}
                  onChange={(choice) =>
                    setSelection({ ...selection, [item.key]: choice })
                  }
                />
              ))}
            </section>
          );
        })}
        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nothing needs a look. Everything imports as is.
          </p>
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dialog
// ---------------------------------------------------------------------------

export function GoogleImportDialog({
  open,
  onOpenChange,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ImportTarget;
}) {
  const [step, setStep] = useState<Step>("connect");
  const [connection, setConnection] = useState<GoogleConnection | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [forms, setForms] = useState<GoogleFormListItem[] | null>(null);
  const [formsError, setFormsError] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [loadingTitle, setLoadingTitle] = useState<string | undefined>();
  const [draft, setDraft] = useState<ImportDraft | null>(null);
  const [selection, setSelection] = useState<ImportSelection>({});
  const [title, setTitle] = useState("");
  const [addEmail, setAddEmail] = useState(true);
  const [how, setHow] = useState<"append" | "replace">("append");
  const [importError, setImportError] = useState<string | null>(null);
  const [done, setDone] = useState<DoneSummary | null>(null);

  const loadForms = useCallback(async () => {
    setForms(null);
    setFormsError(null);
    try {
      setForms(await api.imports.listGoogleForms());
    } catch (err) {
      setFormsError(errorMessage(err));
    }
  }, []);

  // Reset and find out where to start every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setStep("loading");
    setLoadingTitle(undefined);
    setDraft(null);
    setFetchError(null);
    setConnectError(null);
    setImportError(null);
    setDone(null);
    setHow("append");
    api.imports
      .getGoogleConnection()
      .then((current) => {
        if (cancelled) return;
        setConnection(current);
        setStep(current ? "choose" : "connect");
        if (current) void loadForms();
      })
      .catch(() => !cancelled && setStep("connect"));
    return () => {
      cancelled = true;
    };
  }, [open, loadForms]);

  const connect = async () => {
    setConnecting(true);
    setConnectError(null);
    try {
      const next = await api.imports.connectGoogle();
      setConnection(next);
      setStep("choose");
      void loadForms();
    } catch (err) {
      setConnectError(errorMessage(err));
    } finally {
      setConnecting(false);
    }
  };

  const switchAccount = async () => {
    await api.imports.disconnectGoogle().catch(() => undefined);
    setConnection(null);
    setForms(null);
    setFetchError(null);
    setStep("connect");
  };

  const pick = async (formId: string, formTitle?: string) => {
    setLoadingTitle(formTitle);
    setFetchError(null);
    setStep("loading");
    try {
      const raw = await api.imports.getGoogleForm(formId);
      const next = mapGoogleForm(raw);
      setDraft(next);
      setSelection(defaultSelection(next));
      setTitle(next.title);
      setAddEmail(next.collectsEmail);
      setStep("review");
    } catch (err) {
      if (err instanceof ServiceError && err.code === "unauthenticated") {
        setConnection(null);
        setConnectError(
          "Your Google connection expired. Connect again to continue.",
        );
        setStep("connect");
        return;
      }
      setFetchError(errorMessage(err));
      setStep("choose");
    }
  };

  const questionCount = draft
    ? countImportedQuestions(draft, selection) +
      (draft.collectsEmail && addEmail ? 1 : 0)
    : 0;
  const skipped = draft
    ? draft.items.filter((item) => !selection[item.key]).length
    : 0;

  const runImport = async () => {
    if (!draft) return;
    setImportError(null);
    const pages = buildImportPages(draft, selection, {
      addEmailQuestion: draft.collectsEmail && addEmail,
    });
    const summary = {
      questions: questionCount,
      pages: pages.length,
      skipped,
    };
    if (target.mode === "new") {
      setStep("importing");
      try {
        await target.onCreate({ title: title.trim() || draft.title, pages });
        setDone(summary);
      } catch (err) {
        setImportError(errorMessage(err));
        setStep("review");
      }
      return;
    }
    target.onImport(pages, how);
    setDone(summary);
    setStep("done");
  };

  const wide = step === "review";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[92vh] overflow-y-auto",
          wide ? "sm:max-w-2xl" : "sm:max-w-lg",
        )}
        onInteractOutside={(e) => step === "importing" && e.preventDefault()}
      >
        {step === "connect" ? (
          <ConnectStep
            connecting={connecting}
            error={connectError}
            onConnect={connect}
          />
        ) : null}

        {step === "choose" && connection ? (
          <ChooseStep
            connection={connection}
            forms={forms}
            formsError={formsError}
            fetchError={fetchError}
            onRetryList={loadForms}
            onSwitchAccount={switchAccount}
            onPick={pick}
          />
        ) : null}

        {step === "loading" || step === "importing" ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <DialogTitle className="sr-only">
              Import from Google Forms
            </DialogTitle>
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {step === "importing"
                ? `Creating “${title.trim() || draft?.title}”…`
                : loadingTitle
                  ? `Reading “${loadingTitle}” from Google Forms…`
                  : draft === null && connection === null
                    ? "Checking your Google connection…"
                    : "Reading your form from Google Forms…"}
            </p>
          </div>
        ) : null}

        {step === "review" && draft ? (
          <>
            <ReviewStep
              draft={draft}
              target={target}
              title={title}
              setTitle={setTitle}
              selection={selection}
              setSelection={setSelection}
              addEmail={addEmail}
              setAddEmail={setAddEmail}
              how={how}
              setHow={setHow}
            />
            {importError ? <AuthError message={importError} /> : null}
            <DialogFooter className="items-center sm:justify-between">
              <Button
                variant="ghost"
                className="rounded-full"
                onClick={() => setStep("choose")}
              >
                <ArrowLeft size={14} /> Choose another
              </Button>
              <div className="flex items-center gap-3">
                {skipped ? (
                  <span className="text-xs text-muted-foreground">
                    {skipped} skipped
                  </span>
                ) : null}
                <Button
                  className="rounded-full !text-white"
                  onClick={runImport}
                  disabled={questionCount === 0}
                >
                  Import {questionCount} question
                  {questionCount === 1 ? "" : "s"}
                </Button>
              </div>
            </DialogFooter>
          </>
        ) : null}

        {step === "done" && done ? (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <CheckCircle2 className="size-10 text-emerald-600" />
            <DialogHeader className="items-center text-center">
              <DialogTitle>Imported “{draft?.title}”</DialogTitle>
              <DialogDescription>
                {done.questions} question{done.questions === 1 ? "" : "s"} on{" "}
                {done.pages} page
                {done.pages === 1 ? "" : "s"}
                {done.skipped
                  ? `. ${done.skipped} item${done.skipped === 1 ? " was" : "s were"} skipped.`
                  : "."}
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2">
              {target.mode === "into-form" ? (
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    target.onUndo();
                    onOpenChange(false);
                  }}
                >
                  <Undo2 size={14} /> Undo import
                </Button>
              ) : null}
              <Button
                className="rounded-full !text-white"
                onClick={() => onOpenChange(false)}
              >
                Done
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
