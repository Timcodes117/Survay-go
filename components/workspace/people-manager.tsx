"use client";

import {
  Loader2,
  Mail,
  MoreHorizontal,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users2,
} from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ErrorState } from "@/components/dashboard/forms-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { timeAgo } from "@/lib/format";
import {
  api,
  errorMessage,
  type Person,
  type PersonRole,
} from "@/lib/services";
import { parseContactList } from "@/lib/services/people";
import { cn } from "@/lib/utils";

type AssignableRole = Exclude<PersonRole, "owner">;

const ROLES: Array<{ value: AssignableRole; label: string; hint: string }> = [
  {
    value: "editor",
    label: "Editor",
    hint: "Builds, publishes and shares forms",
  },
  {
    value: "viewer",
    label: "Viewer",
    hint: "Sees forms and responses, can't edit",
  },
  {
    value: "contact",
    label: "Contact",
    hint: "Can fill in forms shared with Contacts",
  },
];

const ROLE_LABEL: Record<PersonRole, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
  contact: "Contact",
};

type Tab = "all" | "team" | "contacts";

function usePeople() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setError(null);
    try {
      setPeople(await api.people.list());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { people, setPeople, error, refresh };
}

function RoleSelect({
  value,
  onChange,
  disabled,
  className,
  id,
}: {
  value: AssignableRole;
  onChange: (role: AssignableRole) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as AssignableRole)}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        className={cn("w-32", className)}
        aria-label="Role"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {ROLES.map((role) => (
          <SelectItem key={role.value} value={role.value}>
            {role.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function InviteDialog({
  open,
  defaultRole,
  onClose,
  onInvited,
}: {
  open: boolean;
  defaultRole: AssignableRole;
  onClose: () => void;
  onInvited: (person: Person) => void;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AssignableRole>(defaultRole);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setEmail("");
      setName("");
      setRole(defaultRole);
      setError(null);
    }
  }, [open, defaultRole]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onInvited(await api.people.invite({ email, name, role }));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {role === "contact" ? "Add a contact" : "Invite a collaborator"}
            </DialogTitle>
            <DialogDescription>
              {role === "contact"
                ? "Contacts can open forms whose visibility is set to Contacts."
                : "They get an email invite to join your workspace."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="invite-email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="invite-email"
                type="email"
                autoFocus
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="invite-name" className="text-sm font-medium">
                Name <span className="text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="invite-name"
                value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="invite-role" className="text-sm font-medium">
                Role
              </label>
              <RoleSelect
                id="invite-role"
                value={role}
                onChange={setRole}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                {ROLES.find((r) => r.value === role)?.hint}.
              </p>
            </div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="!text-white"
              disabled={saving || !email.trim()}
            >
              {saving ? <Loader2 className="animate-spin" /> : null}
              {role === "contact" ? "Add contact" : "Send invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ImportContactsDialog({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (summary: { added: number; skipped: number }) => void;
}) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const rows = parseContactList(text);

  useEffect(() => {
    if (open) {
      setText("");
      setError(null);
    }
  }, [open]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!rows.length) return;
    setSaving(true);
    setError(null);
    try {
      onImported(await api.people.importContacts(rows));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Import contacts</DialogTitle>
            <DialogDescription>
              Paste one person per line, like{" "}
              <code className="text-xs">Ada Lovelace, ada@example.com</code>, or
              upload a CSV with name and email columns.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            autoFocus
            aria-label="Contacts"
            rows={7}
            placeholder={"ada@example.com\nGrace Hopper, grace@example.com"}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv,text/plain"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                setText(await file.text());
              } catch {
                setError("Couldn't read that file.");
              }
            }}
          />
          <div className="flex items-center justify-between gap-2 text-sm">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={14} /> Upload CSV
            </Button>
            <span className="text-muted-foreground">
              {rows.length} {rows.length === 1 ? "person" : "people"} found
            </span>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="!text-white"
              disabled={saving || rows.length === 0}
            >
              {saving ? <Loader2 className="animate-spin" /> : null}
              Import
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RemoveDialog({
  person,
  onClose,
  onRemoved,
}: {
  person: Person | null;
  onClose: () => void;
  onRemoved: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<Person | null>(person);
  if (person && person !== shown) setShown(person);

  const confirm = async () => {
    if (!person) return;
    setBusy(true);
    setError(null);
    try {
      await api.people.remove(person.id);
      onRemoved(person.id);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!person} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {shown?.name}?</DialogTitle>
          <DialogDescription>
            {shown?.role === "contact"
              ? "They will no longer be able to open forms shared with Contacts."
              : "They lose access to every form in this workspace."}
          </DialogDescription>
        </DialogHeader>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirm} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PersonRow({
  person,
  onRoleChange,
  onResend,
  onRemove,
}: {
  person: Person;
  onRoleChange: (role: AssignableRole) => void;
  onResend: () => void;
  onRemove: () => void;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
      <Avatar className="size-9 rounded-full">
        <AvatarFallback className="rounded-full text-sm">
          {person.name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 basis-[calc(100%-3.75rem)] sm:basis-auto">
        <p className="flex items-center gap-2 truncate text-sm font-medium">
          <span className="truncate">{person.name}</span>
          {person.isYou ? (
            <span className="text-xs font-normal text-muted-foreground">
              (you)
            </span>
          ) : null}
          {person.status === "invited" ? (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-normal text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
              Invite pending
            </span>
          ) : null}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {person.email}
          {person.isYou ? "" : ` · added ${timeAgo(person.addedAt)}`}
        </p>
      </div>
      <div className="ml-12 flex items-center gap-1 sm:ml-0">
        {person.role === "owner" ? (
          <span className="w-32 px-3 text-sm text-muted-foreground">
            {ROLE_LABEL.owner}
          </span>
        ) : (
          <RoleSelect value={person.role} onChange={onRoleChange} />
        )}
        {person.isYou ? (
          <span className="size-8" />
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${person.name}`}
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {person.status === "invited" ? (
                <>
                  <DropdownMenuItem onSelect={onResend}>
                    <Mail /> Resend invite
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              ) : null}
              <DropdownMenuItem variant="destructive" onSelect={onRemove}>
                <Trash2 /> Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  );
}

/** Collaborators and contacts. Used on the People page and in the editor. */
export function PeopleManager() {
  const { people, setPeople, error, refresh } = usePeople();
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [inviteRole, setInviteRole] = useState<AssignableRole | null>(null);
  const [importing, setImporting] = useState(false);
  const [removing, setRemoving] = useState<Person | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const changeRole = async (person: Person, role: AssignableRole) => {
    setActionError(null);
    try {
      const updated = await api.people.updateRole(person.id, role);
      setPeople((prev) =>
        prev ? prev.map((p) => (p.id === updated.id ? updated : p)) : prev,
      );
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const resend = async (person: Person) => {
    setActionError(null);
    try {
      await api.people.resendInvite(person.id);
      flash(`Invite sent again to ${person.email}`);
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const list = people ?? [];
  const teamCount = list.filter((p) => p.role !== "contact").length;
  const contactCount = list.length - teamCount;
  const needle = query.trim().toLowerCase();
  const visible = list.filter(
    (p) =>
      (tab === "all" ||
        (tab === "team" ? p.role !== "contact" : p.role === "contact")) &&
      (!needle ||
        p.name.toLowerCase().includes(needle) ||
        p.email.includes(needle)),
  );

  const tabs: Array<{ value: Tab; label: string; count: number }> = [
    { value: "all", label: "Everyone", count: list.length },
    { value: "team", label: "Collaborators", count: teamCount },
    { value: "contacts", label: "Contacts", count: contactCount },
  ];

  return (
    <section aria-label="People" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people"
            aria-label="Search people"
            className="pl-9"
          />
        </div>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => setImporting(true)}
          >
            <Upload size={14} /> Import contacts
          </Button>
          <Button
            className="rounded-full !text-white"
            onClick={() =>
              setInviteRole(tab === "contacts" ? "contact" : "editor")
            }
          >
            <UserPlus size={14} /> Invite
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              "rounded-full px-3 py-1 text-sm transition-colors",
              tab === t.value
                ? "bg-muted font-semibold text-foreground"
                : "text-muted-foreground hover:bg-muted/60",
            )}
          >
            {t.label}
            {people ? (
              <span className="ml-1.5 text-xs text-muted-foreground">
                {t.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {notice ? (
        <output className="block rounded-lg bg-muted px-3 py-2 text-sm">
          {notice}
        </output>
      ) : null}
      {actionError ? (
        <p className="text-sm text-destructive">{actionError}</p>
      ) : null}

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !people ? (
        <div className="divide-y rounded-xl border">
          {Array.from({ length: 4 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-9 w-32" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-12 text-center">
          <Users2 className="size-8 text-muted-foreground/60" />
          <div className="space-y-1">
            <p className="font-medium">
              {needle
                ? `No one matches “${query}”`
                : tab === "contacts"
                  ? "No contacts yet"
                  : "Just you so far"}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {needle
                ? "Try a different name or email."
                : tab === "contacts"
                  ? "Add the people who should be able to open forms shared with Contacts, or import a list."
                  : "Invite editors to build forms with you, or viewers to read responses."}
            </p>
          </div>
          {needle ? null : (
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() =>
                setInviteRole(tab === "contacts" ? "contact" : "editor")
              }
            >
              <UserPlus size={14} />
              {tab === "contacts" ? "Add a contact" : "Invite someone"}
            </Button>
          )}
        </div>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {visible.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              onRoleChange={(role) => changeRole(person, role)}
              onResend={() => resend(person)}
              onRemove={() => setRemoving(person)}
            />
          ))}
        </ul>
      )}

      {people &&
      tab !== "contacts" &&
      teamCount === 1 &&
      !needle &&
      visible.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          Working alone? Invite an editor to build forms with you.
        </p>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Invites are saved here now and emailed once your workspace is connected
        to the server.
      </p>

      <InviteDialog
        open={inviteRole !== null}
        defaultRole={inviteRole ?? "editor"}
        onClose={() => setInviteRole(null)}
        onInvited={(person) => {
          setPeople((prev) => {
            if (!prev) return [person];
            const [you, ...rest] = prev;
            return [you, person, ...rest];
          });
          flash(
            person.role === "contact"
              ? `${person.email} added to contacts`
              : `Invite sent to ${person.email}`,
          );
        }}
      />
      <ImportContactsDialog
        open={importing}
        onClose={() => setImporting(false)}
        onImported={({ added, skipped }) => {
          void refresh();
          flash(
            `${added} contact${added === 1 ? "" : "s"} added${
              skipped ? `, ${skipped} skipped (invalid or already added)` : ""
            }`,
          );
        }}
      />
      <RemoveDialog
        person={removing}
        onClose={() => setRemoving(null)}
        onRemoved={(id) =>
          setPeople((prev) => (prev ? prev.filter((p) => p.id !== id) : prev))
        }
      />
    </section>
  );
}
