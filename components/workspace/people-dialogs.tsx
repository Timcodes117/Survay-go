"use client";

import { FileUp, Info, Loader2, X } from "lucide-react";
import {
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { plural } from "@/lib/format";
import { api, errorMessage, type Person } from "@/lib/services";
import { EMAIL_RE, parseContactList } from "@/lib/services/people";
import { cn } from "@/lib/utils";

export type CollaboratorRole = "editor" | "viewer";

export const ROLES: Array<{
  id: CollaboratorRole;
  label: string;
  hint: string;
}> = [
  { id: "editor", label: "Editor", hint: "Builds, publishes and shares" },
  { id: "viewer", label: "Viewer", hint: "Sees forms and responses" },
];

export function InviteDialog({
  open,
  onClose,
  onInvited,
}: {
  open: boolean;
  onClose: () => void;
  onInvited: (people: Person[]) => void;
}) {
  const inputId = useId();
  const [emails, setEmails] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [role, setRole] = useState<CollaboratorRole>("editor");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEmails([]);
    setDraft("");
    setRole("editor");
    setError(null);
  }, [open]);

  /** Turns typed or pasted text into chips. Returns every address so far. */
  const commit = (text: string) => {
    const parts = text
      .split(/[\s,;]+/)
      .map((part) => part.toLowerCase())
      .filter(Boolean);
    const bad = parts.filter((part) => !EMAIL_RE.test(part));
    const next = [
      ...new Set([...emails, ...parts.filter((part) => EMAIL_RE.test(part))]),
    ];
    setEmails(next);
    setDraft(bad.join(" "));
    setError(
      bad.length
        ? `“${bad[0]}” isn’t a full email address, like name@example.com.`
        : null,
    );
    return { next, ok: !bad.length };
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if ([",", ";", " "].includes(event.key)) {
      event.preventDefault();
      if (draft.trim()) commit(draft);
    }
    if (event.key === "Backspace" && !draft && emails.length) {
      setEmails(emails.slice(0, -1));
    }
  };
  const onPaste = (event: ClipboardEvent) => {
    const text = event.clipboardData.getData("text");
    if (!/[\s,;]/.test(text.trim())) return;
    event.preventDefault();
    commit(`${draft} ${text}`);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const { next, ok } = commit(draft);
    if (!ok) return;
    if (!next.length) {
      setError("Add at least one email address.");
      return;
    }
    setSaving(true);
    const invited: Person[] = [];
    try {
      for (const email of next) {
        invited.push(await api.people.invite({ email, role }));
      }
      onClose();
    } catch (err) {
      // Keep only the ones that still need sending.
      setEmails(next.slice(invited.length));
      setError(errorMessage(err));
    } finally {
      setSaving(false);
      if (invited.length) onInvited(invited);
    }
  };

  const total = emails.length + (EMAIL_RE.test(draft.trim()) ? 1 : 0);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="contents">
          <DialogHeader>
            <DialogTitle>Invite people</DialogTitle>
            <DialogDescription>
              They’ll get an email with a link to join this workspace.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label htmlFor={inputId} className="text-sm font-semibold">
              Email addresses
            </label>
            <div
              className={cn(
                "mt-2 flex min-h-11 flex-wrap items-center gap-1.5 rounded-[10px] bg-muted p-1.5 focus-within:ring-2 focus-within:ring-ring/45 focus-within:ring-offset-2 focus-within:ring-offset-card",
                error && "inset-ring-[1.5px] inset-ring-destructive",
              )}
            >
              {emails.map((email) => (
                <span
                  key={email}
                  className="inline-flex h-7 max-w-full items-center gap-1 rounded-lg bg-card pr-1 pl-2.5 text-[13px]"
                >
                  <span className="truncate">{email}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${email}`}
                    onClick={() => setEmails(emails.filter((e) => e !== email))}
                    className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                id={inputId}
                autoFocus
                type="email"
                multiple
                autoComplete="off"
                value={draft}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                placeholder={emails.length ? "Add more" : "name@example.com"}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setError(null);
                }}
                onKeyDown={onKeyDown}
                onPaste={onPaste}
                onBlur={() => EMAIL_RE.test(draft.trim()) && commit(draft)}
                className="h-7 min-w-36 flex-1 bg-transparent px-1.5 text-sm outline-none placeholder:text-subtle max-sm:text-base"
              />
            </div>
            <FieldError id={`${inputId}-error`}>{error}</FieldError>
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">Role</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ROLES.map(({ id, label, hint }) => (
                <label
                  key={id}
                  className={cn(
                    "cursor-pointer rounded-xl px-3.5 py-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring/60",
                    role === id
                      ? "bg-primary-soft inset-ring-[1.5px] inset-ring-primary"
                      : "bg-muted hover:bg-surface-2",
                  )}
                >
                  <input
                    type="radio"
                    name={`${inputId}-role`}
                    checked={role === id}
                    onChange={() => setRole(id)}
                    className="sr-only"
                  />
                  <span className="block font-semibold">{label}</span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">
                    {hint}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <Banner icon={Info} className="text-[13px] text-muted-foreground">
            Invites stay pending until email delivery is switched on.
          </Banner>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              {total > 1 ? `Send ${total} invites` : "Send invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddContactDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (person: Person) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setEmail("");
    setError(null);
  }, [open]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onAdded(await api.people.invite({ email, name, role: "contact" }));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <form onSubmit={submit} noValidate className="contents">
          <DialogHeader>
            <DialogTitle>Add a contact</DialogTitle>
            <DialogDescription>
              Contacts can open forms you share with Contacts. They don’t need
              an account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Email" error={error}>
              <Input
                autoFocus
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
              />
            </Field>
            <Field label="Name" optional>
              <Input
                value={name}
                maxLength={120}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !email.trim()}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              Add contact
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** What a pasted list would do, before anything is saved. */
function review(text: string, known: Set<string>) {
  const seen = new Set(known);
  const fresh: Array<{ email: string; name?: string }> = [];
  const badLines: number[] = [];
  let already = 0;
  for (const { email, name, line } of parseContactList(text)) {
    const key = email.trim().toLowerCase();
    if (!EMAIL_RE.test(key)) badLines.push(line);
    else if (seen.has(key)) already += 1;
    else {
      seen.add(key);
      fresh.push({ email: key, name });
    }
  }
  return { fresh, already, badLines };
}

export function ImportContactsDialog({
  open,
  onClose,
  people,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  people: Person[];
  onImported: (added: number) => void;
}) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setText("");
    setError(null);
  }, [open]);

  const { fresh, already, badLines } = review(
    text,
    new Set(people.map((person) => person.email.toLowerCase())),
  );
  const notes = [
    already ? `${already} already here` : null,
    badLines.length
      ? `${badLines.length} with an email that isn’t valid (line ${badLines.slice(0, 3).join(", ")}${badLines.length > 3 ? "…" : ""})`
      : null,
  ].filter(Boolean);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!fresh.length) return;
    setSaving(true);
    setError(null);
    try {
      const { added } = await api.people.importContacts(fresh);
      onImported(added);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>Import contacts</DialogTitle>
            <DialogDescription>
              Paste one person per line, or upload a CSV with name and email
              columns.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea
              autoFocus
              aria-label="Contacts to import"
              rows={5}
              className="max-h-60 font-mono text-[13px]"
              placeholder={
                "Mae Jemison, mae@example.org\nKatherine Johnson, kj@example.org"
              }
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            {text.trim() ? (
              <Banner
                kind={badLines.length ? "warn" : "neutral"}
                className="text-[13px]"
              >
                <b className="font-semibold">{fresh.length} new</b>
                {notes.length ? `, ${notes.join(", ")}` : ""}.
              </Banner>
            ) : null}
            <FieldError className="mt-0">{error}</FieldError>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv,text/plain"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                setText(await file.text());
                setError(null);
              } catch {
                setError("We couldn’t read that file. Try saving it as CSV.");
              }
            }}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="sm:mr-auto"
              onClick={() => fileRef.current?.click()}
            >
              <FileUp /> Upload CSV
            </Button>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!fresh.length || saving}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              {fresh.length ? `Add ${plural(fresh.length, "contact")}` : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RemovePersonDialog({
  person,
  onClose,
  onRemoved,
}: {
  person: Person | null;
  onClose: () => void;
  onRemoved: (person: Person) => void;
}) {
  const [shown, setShown] = useState(person);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (person && person !== shown) {
    setShown(person);
    setError(null);
  }

  const remove = async () => {
    if (!person) return;
    setBusy(true);
    setError(null);
    try {
      await api.people.remove(person.id);
      onRemoved(person);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!person} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Remove {shown?.name}?</DialogTitle>
          <DialogDescription>
            {shown?.role === "contact"
              ? "They can’t open forms shared with Contacts any more. Answers they sent stay."
              : "They lose access to every form in this workspace. Forms they made stay here."}
          </DialogDescription>
        </DialogHeader>
        <FieldError className="mt-0">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={() => void remove()}
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
