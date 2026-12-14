"use client";

import {
  AlertCircle,
  BarChart3,
  Copy,
  FileText,
  Link2,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  GoogleFormsGlyph,
  GoogleImportDialog,
} from "@/components/import/google-import-dialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import { timeAgo } from "@/lib/format";
import { api, errorMessage, type FormSummary } from "@/lib/services";
import type { FormTemplate } from "@/lib/services/forms";
import { cn } from "@/lib/utils";

export function useFormsList() {
  const [forms, setForms] = useState<FormSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      setForms(await api.forms.list());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { forms, error, refresh, setForms };
}

export function NewFormButton({ size }: { size?: "default" | "lg" }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const create = async (template: FormTemplate) => {
    setCreating(true);
    setError(null);
    try {
      const form = await api.forms.create({
        template,
        title: template === "sample" ? "Sample survey" : undefined,
      });
      router.push(`/dashboard/${form.id}/editor`);
    } catch (err) {
      setError(errorMessage(err));
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size={size}
            className="rounded-full !text-white"
            disabled={creating}
          >
            {creating ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            New form
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem onSelect={() => create("blank")}>
            <FileText />
            <div>
              <p>Blank form</p>
              <p className="text-xs text-muted-foreground">
                Start with a title and one question
              </p>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => create("sample")}>
            <Sparkles />
            <div>
              <p>Sample survey</p>
              <p className="text-xs text-muted-foreground">
                Multi-page example with every field type
              </p>
            </div>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setImporting(true)}>
            <GoogleFormsGlyph className="size-5 rounded-md" />
            <div>
              <p>Import from Google Forms</p>
              <p className="text-xs text-muted-foreground">
                Copy the questions from a form you already have
              </p>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <GoogleImportDialog
        open={importing}
        onOpenChange={setImporting}
        target={{
          mode: "new",
          onCreate: async ({ title, pages }) => {
            const form = await api.forms.create({ title, pages });
            router.push(`/dashboard/${form.id}/editor`);
          },
        }}
      />
    </div>
  );
}

function RenameDialog({
  form,
  onClose,
  onRenamed,
}: {
  form: FormSummary | null;
  onClose: () => void;
  onRenamed: (form: FormSummary) => void;
}) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (form) {
      setTitle(form.title);
      setError(null);
    }
  }, [form]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form || !title.trim()) return;
    setSaving(true);
    try {
      const updated = await api.forms.update(form.id, { title });
      onRenamed({
        ...form,
        title: updated.title,
        updatedAt: updated.updatedAt,
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!form} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Rename form</DialogTitle>
            <DialogDescription>
              Respondents see this title on the public form.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            aria-label="Form title"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
          />
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="!text-white"
              disabled={saving || !title.trim()}
            >
              {saving ? <Loader2 className="animate-spin" /> : null}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({
  form,
  onClose,
  onDeleted,
}: {
  form: FormSummary | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Keep the last form's text while the dialog animates closed.
  const [shown, setShown] = useState<FormSummary | null>(form);
  if (form && form !== shown) setShown(form);
  const count = shown?.responseCount ?? 0;

  const confirm = async () => {
    if (!form) return;
    setDeleting(true);
    setError(null);
    try {
      await api.forms.remove(form.id);
      onDeleted(form.id);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={!!form} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{shown?.title}”?</DialogTitle>
          <DialogDescription>
            {`This deletes the form, its ${count} ${count === 1 ? "response" : "responses"} and its settings. You can't undo this.`}
          </DialogDescription>
        </DialogHeader>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={deleting}
          >
            {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Delete form
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StatusBadge({ form }: { form: FormSummary }) {
  const live = form.status === "published";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        live
          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
          : "bg-muted text-muted-foreground",
      )}
    >
      {live ? (form.hasUnpublishedChanges ? "Live · edited" : "Live") : "Draft"}
    </span>
  );
}

function FormCard({
  form,
  onRename,
  onDelete,
  onDuplicate,
}: {
  form: FormSummary;
  onRename: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    await navigator.clipboard
      .writeText(`${window.location.origin}/forms/${form.id}`)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => undefined);
  };

  return (
    <div className="group relative flex flex-col rounded-xl border bg-card transition-shadow hover:shadow-md">
      <Link
        href={`/dashboard/${form.id}/editor`}
        className="flex flex-1 flex-col gap-3 p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
      >
        <div className="flex h-24 items-center justify-center rounded-lg bg-muted/50">
          <FileText className="size-8 text-muted-foreground/50" />
        </div>
        <div className="space-y-1 pr-8">
          <p className="truncate font-medium">{form.title}</p>
          <p className="text-xs text-muted-foreground">
            Edited {timeAgo(form.updatedAt)}
          </p>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {form.fieldCount} question{form.fieldCount === 1 ? "" : "s"} ·{" "}
            {form.responseCount} response
            {form.responseCount === 1 ? "" : "s"}
          </span>
          <StatusBadge form={form} />
        </div>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute right-7 top-7 bg-background/80 opacity-80 group-hover:opacity-100"
            aria-label={`Actions for ${form.title}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/${form.id}/responses`}>
              <BarChart3 /> Responses
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onRename}>
            <Pencil /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onDuplicate}>
            <Copy /> Duplicate
          </DropdownMenuItem>
          {form.status === "published" ? (
            <DropdownMenuItem onSelect={copyLink}>
              <Link2 /> {copied ? "Copied!" : "Copy public link"}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function FormsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
        <div key={i} className="space-y-3 rounded-xl border p-5">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
      <AlertCircle className="size-6 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button variant="outline" className="rounded-full" onClick={onRetry}>
          <RotateCw size={14} /> Try again
        </Button>
      ) : null}
    </div>
  );
}

/** Forms grid with search and per-form actions. */
export function FormsList({ limit }: { limit?: number }) {
  const { forms, error, refresh, setForms } = useFormsList();
  const [query, setQuery] = useState("");
  const [renaming, setRenaming] = useState<FormSummary | null>(null);
  const [deleting, setDeleting] = useState<FormSummary | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const duplicate = async (form: FormSummary) => {
    setActionError(null);
    try {
      await api.forms.duplicate(form.id);
      await refresh();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  if (error) return <ErrorState message={error} onRetry={refresh} />;
  if (!forms) return <FormsGridSkeleton />;

  if (forms.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-14 text-center">
        <FileText className="size-10 text-muted-foreground/50" />
        <div className="space-y-1">
          <p className="text-lg font-medium">No forms yet</p>
          <p className="text-sm text-muted-foreground">
            Create your first form, start from the sample survey, or import one
            from Google Forms.
          </p>
        </div>
        <NewFormButton />
      </div>
    );
  }

  const needle = query.trim().toLowerCase();
  const visible = forms
    .filter((form) => !needle || form.title.toLowerCase().includes(needle))
    .slice(0, limit);

  return (
    <div className="space-y-4">
      {limit ? null : (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search forms"
            aria-label="Search forms"
            className="pl-9"
          />
        </div>
      )}
      {actionError ? (
        <p className="text-sm text-destructive">{actionError}</p>
      ) : null}
      {visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No forms match “{query}”.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((form) => (
            <FormCard
              key={form.id}
              form={form}
              onRename={() => setRenaming(form)}
              onDelete={() => setDeleting(form)}
              onDuplicate={() => duplicate(form)}
            />
          ))}
        </div>
      )}
      <RenameDialog
        form={renaming}
        onClose={() => setRenaming(null)}
        onRenamed={(updated) =>
          setForms((prev) =>
            prev ? prev.map((f) => (f.id === updated.id ? updated : f)) : prev,
          )
        }
      />
      <DeleteDialog
        form={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={(id) =>
          setForms((prev) => (prev ? prev.filter((f) => f.id !== id) : prev))
        }
      />
    </div>
  );
}
