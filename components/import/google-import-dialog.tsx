"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Loader2,
  RefreshCw,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { OptionMark, OptionRow } from "@/components/ui/option-row";
import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  buildImportPages,
  countImportedQuestions,
  defaultSelection,
  type ImportDraft,
  type ImportItem,
  type ImportSelection,
  mapGoogleForm,
  parseGoogleFormLink,
} from "@/lib/form/google-forms";
import { plural, timeAgo } from "@/lib/format";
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
      onCreate: (input: {
        title: string;
        pages: FormPage[];
      }) => Promise<{ id: string }>;
    }
  | {
      mode: "into-form";
      pageCount: number;
      onImport: (pages: FormPage[], how: "append" | "replace") => void;
      onUndo: () => void;
    };

type Step =
  | "checking"
  | "connect"
  | "expired"
  | "choose"
  | "reading"
  | "failed"
  | "review"
  | "done";

interface Done {
  title: string;
  questions: number;
  pages: number;
  skipped: string[];
  /** Set when a new form was created. */
  formId?: string;
}

const PROMISES = [
  "Questions, sections and descriptions come across.",
  "Anything that doesn’t fit is flagged before you import.",
  "Your Google form and its responses are never changed.",
];

const GoogleLogo = ({ size = 16 }: { size?: number }) => (
  <Image src="/brand/google.svg" alt="" width={size} height={size} />
);

/** Title row. Phones get a back arrow in place of the Google tile. */
function Header({
  title = "Import from Google Forms",
  subtitle,
  onBack,
  backEverywhere,
  aside,
}: {
  title?: string;
  subtitle: string;
  onBack: () => void;
  backEverywhere?: boolean;
  aside?: ReactNode;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b px-3 py-3 sm:items-start sm:gap-3.5 sm:border-0 sm:px-6 sm:pt-[22px] sm:pb-0">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Back"
        onClick={onBack}
        className={cn("max-sm:size-9", !backEverywhere && "sm:hidden")}
      >
        <ArrowLeft />
      </Button>
      {backEverywhere ? null : (
        <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-muted sm:grid">
          <GoogleLogo size={20} />
        </span>
      )}
      <div className="min-w-0 flex-1 sm:pr-10">
        <DialogTitle className="truncate text-[15px] max-sm:text-[15px] max-sm:tracking-normal sm:text-lg">
          {title}
        </DialogTitle>
        <p className="mt-[3px] text-[13px] text-muted-foreground max-sm:hidden">
          {subtitle}
        </p>
      </div>
      {aside}
    </div>
  );
}

function Footer({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-auto flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t px-6 py-4 max-sm:border-0 max-sm:px-5 max-sm:pb-7">
      <span className="text-[13px] text-muted-foreground">{note}</span>
      <div className="flex gap-2 max-sm:w-full max-sm:flex-col-reverse max-sm:[&>button]:h-[50px] max-sm:[&>button]:rounded-xl max-sm:[&>button]:text-[15px]">
        {children}
      </div>
    </div>
  );
}

function Account({ email, onSwitch }: { email: string; onSwitch: () => void }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-muted px-3 py-2.5 text-[13px]">
      <span className="size-1.5 shrink-0 rounded-full bg-success" />
      <span className="min-w-0 flex-1 truncate">
        Connected as <b className="font-semibold">{email}</b>
      </span>
      <button
        type="button"
        onClick={onSwitch}
        className="rounded font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        Switch
      </button>
    </div>
  );
}

function ChooseStep({
  connection,
  onSwitch,
  onPick,
  onCancel,
}: {
  connection: GoogleConnection;
  onSwitch: () => void;
  onPick: (formId: string, title?: string) => void;
  onCancel: () => void;
}) {
  const [forms, setForms] = useState<GoogleFormListItem[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const linkRef = useRef<HTMLInputElement>(null);
  const formId = useId();

  const load = useCallback(() => {
    setForms(null);
    setListError(null);
    api.imports.listGoogleForms().then(setForms, (error) => {
      setListError(errorMessage(error));
    });
  }, []);
  useEffect(() => load(), [load]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (link.trim()) {
      const parsed = parseGoogleFormLink(link);
      if (parsed.ok) onPick(parsed.formId);
      else setLinkError(parsed.message);
      return;
    }
    const form = forms?.find((item) => item.formId === picked);
    if (form) onPick(form.formId, form.title);
  };

  const needle = query.trim().toLowerCase();
  const visible = forms?.filter((form) =>
    form.title.toLowerCase().includes(needle),
  );
  // An empty account hides the link field until it is asked for.
  const [wantsLink, setWantsLink] = useState(false);
  if (forms?.length === 0 && !wantsLink) {
    return (
      <>
        <div className="px-5 pt-5 sm:px-6">
          <Account email={connection.email} onSwitch={onSwitch} />
        </div>
        <EmptyState
          illustration="empty-search"
          title="No forms in this account"
          className="px-6 pt-4 pb-8"
          actions={
            <>
              <Button variant="outline" onClick={onSwitch}>
                Switch account
              </Button>
              <Button variant="outline" onClick={() => setWantsLink(true)}>
                Paste a link
              </Button>
            </>
          }
        >
          Try another Google account, or paste a link to a form someone shared
          with you.
        </EmptyState>
        <Footer>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </Footer>
      </>
    );
  }

  return (
    <>
      <form
        id={formId}
        onSubmit={submit}
        className="min-h-0 overflow-y-auto px-5 py-5 sm:px-6"
      >
        <Account email={connection.email} onSwitch={onSwitch} />
        <Field
          label="Paste a form link"
          error={linkError}
          className="mt-[18px]"
        >
          <Input
            ref={linkRef}
            value={link}
            className="text-sm max-sm:h-12 max-sm:text-base"
            placeholder="https://docs.google.com/forms/…"
            onChange={(event) => {
              setLink(event.target.value);
              setLinkError(null);
              if (event.target.value) setPicked(null);
            }}
          />
        </Field>
        {forms?.length === 0 ? null : listError ? (
          <Banner
            kind="bad"
            className="mt-5"
            action={
              <Button variant="outline" size="sm" onClick={load}>
                Try again
              </Button>
            }
          >
            {listError}
          </Banner>
        ) : !visible ? (
          <>
            <p className="mt-5 mb-3 flex items-center gap-2 text-[13px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Looking through your Google Forms…
            </p>
            <div className="flex flex-col gap-1.5">
              {[190, 150, 210].map((width) => (
                <div
                  key={width}
                  className="flex min-h-14 items-center gap-3 rounded-xl bg-muted px-4"
                >
                  <Skeleton className="size-[18px] rounded-full" />
                  <span>
                    <Skeleton className="h-3" style={{ width }} />
                    <Skeleton className="mt-2 h-[9px] w-[120px]" />
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-subtle">
              <span className="h-px flex-1 bg-border" />
              or pick one from your Drive
              <span className="h-px flex-1 bg-border" />
            </div>
            {(forms?.length ?? 0) > 6 ? (
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder="Search your Google Forms"
                className="mb-2"
              />
            ) : null}
            <div className="flex max-h-[300px] flex-col gap-1.5 overflow-y-auto p-0.5 max-sm:max-h-none max-sm:gap-2">
              {visible.map((form) => (
                <OptionRow
                  key={form.formId}
                  type="radio"
                  name="google-form"
                  checked={picked === form.formId}
                  onChange={() => {
                    setPicked(form.formId);
                    setLink("");
                    setLinkError(null);
                  }}
                  className="min-h-14 max-sm:min-h-16"
                >
                  <span className="block truncate text-sm font-semibold max-sm:text-[15px]">
                    {form.title}
                  </span>
                  <span className="block text-[13px] font-normal text-muted-foreground">
                    {plural(form.questionCount, "question")} · edited{" "}
                    {timeAgo(form.updatedAt)}
                  </span>
                </OptionRow>
              ))}
              {visible.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No forms match “{query}”
                </p>
              ) : null}
            </div>
          </>
        )}
        {api.imports.isDemo ? (
          <p className="mt-4 text-xs text-muted-foreground">
            These are sample forms until Google sign-in is switched on.
          </p>
        ) : null}
      </form>
      <Footer note="Read-only access. Nothing changes in Google.">
        <Button variant="ghost" className="max-sm:hidden" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          form={formId}
          disabled={!link.trim() && picked === null}
        >
          Review questions <ArrowRight />
        </Button>
      </Footer>
    </>
  );
}

const needsLook = (item: ImportItem) =>
  item.status === "attention" || item.status === "unsupported";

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
  const impossible = item.conversions.length === 0;
  const conversion =
    item.conversions.find(({ id }) => id === choice) ?? item.conversions[0];
  const flagged = needsLook(item);

  return (
    <div
      className={cn(
        "py-2.5 text-sm",
        flagged
          ? "my-2 rounded-xl bg-warn-soft px-3 py-3"
          : "border-b last:border-0",
      )}
    >
      <div className="grid grid-cols-[18px_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[18px_1fr_130px_14px_140px]">
        <label
          className={cn(
            "contents",
            impossible ? "cursor-not-allowed" : "cursor-pointer",
          )}
        >
          <input
            type="checkbox"
            checked={included}
            disabled={impossible}
            onChange={(event) =>
              onChange(
                event.target.checked ? (item.conversions[0]?.id ?? null) : null,
              )
            }
            className="peer sr-only"
          />
          <OptionMark
            type="checkbox"
            checked={included}
            className="peer-focus-visible:ring-2 peer-focus-visible:ring-ring/60 peer-focus-visible:ring-offset-2 peer-disabled:opacity-45"
          />
          <span
            className={cn(
              "min-w-0 font-medium max-sm:text-[15px] max-sm:font-semibold",
              !included && "text-muted-foreground",
            )}
          >
            {item.title}
          </span>
        </label>
        <span className="flex flex-wrap items-center gap-1.5 text-[13px] max-sm:col-start-2 sm:contents">
          <span className="text-muted-foreground">{item.sourceType}</span>
          <ArrowRight className="size-3 text-subtle sm:size-3.5" />
          {impossible ? (
            <Chip className="justify-self-start bg-card">Skipped</Chip>
          ) : included && item.conversions.length > 1 ? (
            <Select value={choice ?? undefined} onValueChange={onChange}>
              <SelectTrigger
                size="sm"
                aria-label={`Import “${item.title}” as`}
                className={cn(
                  "sm:w-full",
                  flagged &&
                    "bg-card inset-ring inset-ring-border-strong hover:bg-muted",
                )}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {item.conversions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Chip
              tone={included && item.status === "adapted" ? "blue" : "neutral"}
              className="justify-self-start"
            >
              {included ? conversion?.label : "Skipped"}
            </Chip>
          )}
        </span>
      </div>
      {item.notes.map((note) => (
        <p
          key={note}
          className={cn(
            "mt-2 ml-[30px] flex gap-1.5 text-[13px]",
            flagged ? "text-warn" : "text-muted-foreground",
          )}
        >
          {flagged ? (
            <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
          ) : null}
          {note}
        </p>
      ))}
    </div>
  );
}

const PLACEMENTS = [
  {
    value: "append",
    label: "Add as new pages",
    hint: (pages: number) => `After your ${plural(pages, "current page")}`,
  },
  {
    value: "replace",
    label: "Replace this form",
    hint: () => "Swaps out every page. You can undo.",
  },
] as const;

function ReviewStep({
  draft,
  target,
  onCancel,
  onImport,
}: {
  draft: ImportDraft;
  target: ImportTarget;
  onCancel: () => void;
  onImport: (input: {
    title: string;
    pages: FormPage[];
    how: "append" | "replace";
    questions: number;
    skipped: string[];
  }) => Promise<void>;
}) {
  const [selection, setSelection] = useState<ImportSelection>(() =>
    defaultSelection(draft),
  );
  const [title, setTitle] = useState(draft.title);
  const [addEmail, setAddEmail] = useState(draft.collectsEmail);
  const [how, setHow] = useState<"append" | "replace">("append");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withEmail = draft.collectsEmail && addEmail;
  const questions =
    countImportedQuestions(draft, selection) + (withEmail ? 1 : 0);
  const skipped = draft.items.filter((item) => !selection[item.key]);

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      await onImport({
        title: title.trim() || draft.title,
        pages: buildImportPages(draft, selection, {
          addEmailQuestion: withEmail,
        }),
        how,
        questions,
        skipped: skipped.map((item) => item.title),
      });
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <>
      <div className="min-h-0 overflow-y-auto border-t px-5 pt-4 pb-4 max-sm:border-0 sm:px-6">
        {target.mode === "new" ? (
          <Field label="Form name">
            <Input
              value={title}
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
        ) : (
          <div className="grid gap-2 p-0.5 sm:grid-cols-2">
            {PLACEMENTS.map((option) => (
              <OptionRow
                key={option.value}
                type="radio"
                name="import-placement"
                checked={how === option.value}
                onChange={() => setHow(option.value)}
              >
                <span className="block text-sm font-semibold">
                  {option.label}
                </span>
                <span className="block text-[13px] font-normal text-muted-foreground">
                  {option.hint(target.pageCount)}
                </span>
              </OptionRow>
            ))}
          </div>
        )}
        {draft.collectsEmail ? (
          <OptionRow
            type="checkbox"
            checked={addEmail}
            onChange={setAddEmail}
            className="mt-2 text-sm"
          >
            <span className="font-medium">
              Google collected emails. Ask for one at the start.
            </span>
          </OptionRow>
        ) : null}
        {draft.formNotes.map((note) => (
          <Banner key={note} className="mt-2 text-[13px]">
            {note}
          </Banner>
        ))}
        {draft.sections.map((section, index) => {
          const items = draft.items.filter((item) => item.section === index);
          if (!items.length) return null;
          return (
            <section key={`${index}-${section.title}`}>
              <h3 className="pt-4 pb-2 text-xs font-medium text-muted-foreground">
                Page {index + 1} · {section.title}
              </h3>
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
        <FieldError>{error}</FieldError>
      </div>
      <Footer
        note={`${draft.items.length - skipped.length} of ${draft.items.length} selected`}
      >
        <Button variant="ghost" className="max-sm:hidden" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          disabled={questions === 0 || saving}
          onClick={() => void submit()}
        >
          {saving ? <Loader2 className="animate-spin" /> : null}
          {target.mode === "new" ? "Create form with" : "Add"}{" "}
          {plural(questions, "question")}
        </Button>
      </Footer>
    </>
  );
}

/** Step-by-step Google Forms import. A full screen on phones. */
export function GoogleImportDialog({
  open,
  onOpenChange,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ImportTarget;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("checking");
  const [connection, setConnection] = useState<GoogleConnection | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ id: string; title?: string }>();
  const [draft, setDraft] = useState<ImportDraft | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  // Lets a cancelled read finish without changing the screen.
  const readRef = useRef(0);

  const close = () => onOpenChange(false);

  // Find out where to start every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setStep("checking");
    setError(null);
    setDraft(null);
    setDone(null);
    setPicked(undefined);
    api.imports.getGoogleConnection().then(
      (current) => {
        if (cancelled) return;
        setConnection(current);
        setStep(current ? "choose" : "connect");
      },
      () => !cancelled && setStep("connect"),
    );
    return () => {
      cancelled = true;
      readRef.current += 1;
    };
  }, [open]);

  const connect = async () => {
    setConnecting(true);
    setError(null);
    try {
      setConnection(await api.imports.connectGoogle());
      setStep("choose");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setConnecting(false);
    }
  };

  const switchAccount = async () => {
    await api.imports.disconnectGoogle().catch(() => undefined);
    setConnection(null);
    setError(null);
    setStep("connect");
  };

  const read = async (id: string, title?: string) => {
    const run = ++readRef.current;
    setPicked({ id, title });
    setStep("reading");
    try {
      const next = mapGoogleForm(await api.imports.getGoogleForm(id));
      if (run !== readRef.current) return;
      setDraft(next);
      setStep("review");
    } catch (err) {
      if (run !== readRef.current) return;
      if (err instanceof ServiceError && err.code === "unauthenticated") {
        setStep("expired");
        return;
      }
      setError(errorMessage(err));
      setStep("failed");
    }
  };

  const toChoose = () => {
    readRef.current += 1;
    setError(null);
    setStep("choose");
  };

  const flagged = draft?.items.filter(needsLook).length ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className={cn(
          "flex flex-col gap-0 overflow-hidden p-0 max-sm:inset-0 max-sm:max-h-none max-sm:overflow-hidden max-sm:rounded-none max-sm:p-0 max-sm:before:hidden sm:overflow-hidden sm:rounded-[22px] sm:p-0",
          step === "review" ? "sm:max-w-[680px]" : "sm:max-w-[560px]",
        )}
      >
        {step === "checking" || step === "connect" ? (
          <>
            <Header subtitle="Bring a form you already have" onBack={close} />
            <EmptyState
              illustration="loading-import"
              title="Connect your Google account"
              className="px-6 pt-4 pb-6"
            >
              So Survay Go can read the forms you pick.
            </EmptyState>
            <ul className="flex flex-col gap-3 px-6 pb-6 text-sm">
              {PROMISES.map((text) => (
                <li key={text} className="flex gap-2.5">
                  <Check className="mt-[3px] size-3.5 shrink-0 text-success" />
                  {text}
                </li>
              ))}
            </ul>
            {error ? (
              <Banner kind="bad" className="mx-6 mb-6">
                {error}
              </Banner>
            ) : null}
            <Footer note="Read-only. Disconnect any time.">
              <Button variant="ghost" className="max-sm:hidden" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="dark"
                disabled={connecting || step === "checking"}
                onClick={() => void connect()}
              >
                {connecting ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <GoogleLogo />
                )}
                Connect Google
              </Button>
            </Footer>
          </>
        ) : null}

        {step === "choose" && connection ? (
          <>
            <Header subtitle="Step 1 of 2 · Choose a form" onBack={close} />
            <ChooseStep
              connection={connection}
              onSwitch={() => void switchAccount()}
              onPick={(id, title) => void read(id, title)}
              onCancel={close}
            />
          </>
        ) : null}

        {step === "expired" ? (
          <>
            <Header subtitle="Step 1 of 2 · Choose a form" onBack={close} />
            <EmptyState
              illustration="link-expired"
              title="Your Google connection expired"
              className="px-6 pt-4 pb-8 max-sm:my-auto"
              actions={
                <Button
                  variant="dark"
                  disabled={connecting}
                  onClick={() => void connect()}
                >
                  {connecting ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <GoogleLogo />
                  )}
                  Connect again
                </Button>
              }
            >
              {error ?? "Connect again and you’ll come straight back here."}
            </EmptyState>
          </>
        ) : null}

        {step === "reading" ? (
          <>
            <Header
              subtitle={picked?.title ?? "From your link"}
              onBack={toChoose}
            />
            <EmptyState
              illustration="loading-import"
              title="Reading your form"
              className="px-6 pt-6 pb-3 max-sm:my-auto"
            >
              Matching its questions to Survay Go. This takes a few seconds.
            </EmptyState>
            <div className="mx-auto mt-3 mb-8 h-1.5 w-[min(260px,70%)] overflow-hidden rounded-full bg-surface-2 sm:w-[calc(100%-6rem)]">
              <div className="h-full w-2/5 animate-[indeterminate_1.4s_ease-in-out_infinite] rounded-full bg-primary" />
            </div>
            <Footer note="Nothing is saved yet.">
              <Button variant="ghost" onClick={toChoose}>
                Cancel
              </Button>
            </Footer>
          </>
        ) : null}

        {step === "failed" ? (
          <>
            <Header
              subtitle={picked?.title ?? "From your link"}
              onBack={toChoose}
            />
            <EmptyState
              illustration="import-failed"
              title="We couldn’t read that form"
              className="px-6 pt-4 pb-8 max-sm:my-auto"
              actions={
                <>
                  <Button
                    onClick={() => picked && void read(picked.id, picked.title)}
                  >
                    <RefreshCw /> Try again
                  </Button>
                  <Button variant="outline" onClick={toChoose}>
                    Choose another
                  </Button>
                </>
              }
            >
              {error}
            </EmptyState>
          </>
        ) : null}

        {step === "review" && draft ? (
          <>
            <Header
              title={draft.title}
              subtitle={`Step 2 of 2 · ${plural(draft.items.length, "item")} on ${plural(draft.sections.length, "page")}`}
              onBack={toChoose}
              backEverywhere
              aside={
                flagged ? (
                  <Chip tone="warn" className="sm:mr-10">
                    <CircleAlert className="size-3" />
                    {flagged} to review
                  </Chip>
                ) : null
              }
            />
            <span className="h-4 max-sm:hidden" />
            <ReviewStep
              draft={draft}
              target={target}
              onCancel={close}
              onImport={async (input) => {
                const summary = {
                  title: input.title,
                  questions: input.questions,
                  pages: input.pages.length,
                  skipped: input.skipped,
                };
                if (target.mode === "new") {
                  const form = await target.onCreate(input);
                  setDone({ ...summary, formId: form.id });
                } else {
                  target.onImport(input.pages, input.how);
                  setDone(summary);
                }
                setStep("done");
              }}
            />
          </>
        ) : null}

        {step === "done" && done ? (
          <div className="px-6 py-8 max-sm:my-auto">
            <DialogTitle className="sr-only">Import finished</DialogTitle>
            <EmptyState
              illustration="form-published"
              title={`“${done.title}” is ready`}
              actions={
                <>
                  <Button
                    onClick={() => {
                      close();
                      if (done.formId) {
                        router.push(`/dashboard/${done.formId}/editor`);
                      }
                    }}
                  >
                    Open the form
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (target.mode === "into-form") target.onUndo();
                      else if (done.formId) {
                        void api.forms.remove(done.formId);
                      }
                      close();
                    }}
                  >
                    Undo import
                  </Button>
                </>
              }
            >
              {plural(done.questions, "question")} on{" "}
              {plural(done.pages, "page")}
              {target.mode === "new" ? ", saved as a draft." : "."}
              {done.skipped.length
                ? ` ${plural(done.skipped.length, "item")} skipped.`
                : ""}
            </EmptyState>
            {done.skipped.length ? (
              <Banner
                kind="warn"
                icon={CircleAlert}
                className="mt-6 text-[13px]"
              >
                <b className="font-semibold">Skipped:</b>{" "}
                {done.skipped.map((name) => `“${name}”`).join(", ")}
              </Banner>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
