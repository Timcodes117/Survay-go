"use client";

import {
  ChartColumn,
  Copy,
  Download,
  Ellipsis,
  Link2,
  Loader2,
  type LucideIcon,
  Pencil,
  Trash2,
  Type,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  type FormEvent,
  Fragment,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Banner } from "@/components/ui/banner";
import { BottomSheet, BottomSheetOption } from "@/components/ui/bottom-sheet";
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
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { showToast } from "@/contexts/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  downloadFile,
  fileSafe,
  responsesToCsv,
} from "@/lib/form/responses-export";
import { plural } from "@/lib/format";
import { api, errorMessage, type FormSummary } from "@/lib/services";
import { answerableFields } from "@/lib/services/responses";

type ActionId =
  | "edit"
  | "responses"
  | "copy"
  | "rename"
  | "duplicate"
  | "delete";

const ACTIONS: Array<{ id: ActionId; label: string; Icon: LucideIcon }> = [
  { id: "edit", label: "Open editor", Icon: Pencil },
  { id: "responses", label: "Responses", Icon: ChartColumn },
  { id: "copy", label: "Copy link", Icon: Link2 },
  { id: "rename", label: "Rename", Icon: Type },
  { id: "duplicate", label: "Duplicate", Icon: Copy },
  { id: "delete", label: "Delete", Icon: Trash2 },
];

/** Drafts have no public link to copy yet. */
const actionsFor = (form: FormSummary) =>
  ACTIONS.filter(({ id }) => id !== "copy" || form.status === "published");

export async function copyFormLink(id: string) {
  try {
    await navigator.clipboard.writeText(
      `${window.location.origin}/forms/${id}`,
    );
    showToast("Link copied");
  } catch {
    showToast("Your browser blocked copying the link");
  }
}

async function exportAnswers(form: FormSummary) {
  const [record, responses] = await Promise.all([
    api.forms.get(form.id),
    api.responses.list(form.id),
  ]);
  downloadFile(
    `${fileSafe(form.title)}.csv`,
    responsesToCsv(
      responses,
      answerableFields(record.publishedPages ?? record.pages),
    ),
    "text/csv",
  );
}

type Run = (action: ActionId, form: FormSummary) => void;

const FormActionsContext = createContext<Run | null>(null);

/** Runs form actions and owns their dialogs, for any list inside it. */
export function FormActionsProvider({
  onChanged,
  children,
}: {
  /** Called after a rename, copy or delete so the list can refresh. */
  onChanged: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const [renaming, setRenaming] = useState<FormSummary | null>(null);
  const [deleting, setDeleting] = useState<FormSummary | null>(null);

  const run = useMemo<Run>(
    () => (action, form) => {
      if (action === "edit") router.push(`/dashboard/${form.id}/editor`);
      if (action === "responses") {
        router.push(`/dashboard/${form.id}/responses`);
      }
      if (action === "copy") void copyFormLink(form.id);
      if (action === "rename") setRenaming(form);
      if (action === "delete") setDeleting(form);
      if (action === "duplicate") {
        api.forms.duplicate(form.id).then(
          (copy) => {
            onChanged();
            showToast(`Copied to “${copy.title}”`, {
              action: {
                label: "Open",
                onClick: () => router.push(`/dashboard/${copy.id}/editor`),
              },
            });
          },
          (error) => showToast(errorMessage(error)),
        );
      }
    },
    [router, onChanged],
  );

  return (
    <FormActionsContext.Provider value={run}>
      {children}
      <RenameFormDialog
        form={renaming}
        onClose={() => setRenaming(null)}
        onRenamed={onChanged}
      />
      <DeleteFormDialog
        form={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={onChanged}
      />
    </FormActionsContext.Provider>
  );
}

/** The "more" button on a form. Menu on desktop, sheet on phones. */
export function FormActionsButton({ form }: { form: FormSummary }) {
  const run = useContext(FormActionsContext);
  if (!run) throw new Error("FormActionsButton needs <FormActionsProvider>");
  const isPhone = useIsMobile();
  const [open, setOpen] = useState(false);
  const label = `Actions for ${form.title}`;

  if (isPhone) {
    return (
      <>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          onClick={() => setOpen(true)}
        >
          <Ellipsis />
        </Button>
        <BottomSheet
          open={open}
          onOpenChange={setOpen}
          title={form.title}
          description={`${plural(form.responseCount, "response")} · ${form.status === "published" ? "live" : "draft"}`}
        >
          {actionsFor(form).map(({ id, label: text, Icon }) => (
            <BottomSheetOption
              key={id}
              icon={<Icon />}
              tone={id === "delete" ? "danger" : undefined}
              label={text}
              onSelect={() => {
                setOpen(false);
                run(id, form);
              }}
            />
          ))}
        </BottomSheet>
      </>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[210px]">
        {actionsFor(form).map(({ id, label: text, Icon }) => (
          <Fragment key={id}>
            {id === "delete" ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem
              variant={id === "delete" ? "destructive" : "default"}
              onSelect={() => run(id, form)}
            >
              <Icon /> {text}
            </DropdownMenuItem>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RenameFormDialog({
  form,
  onClose,
  onRenamed,
}: {
  form: FormSummary | null;
  onClose: () => void;
  onRenamed: () => void;
}) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!form) return;
    setTitle(form.title);
    setError(null);
  }, [form]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (!title.trim()) {
      setError("Give this a name.");
      return;
    }
    setSaving(true);
    try {
      await api.forms.update(form.id, { title });
      onRenamed();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!form} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>Rename form</DialogTitle>
            <DialogDescription>
              Respondents see this title on the public form.
            </DialogDescription>
          </DialogHeader>
          <Field label="Form title" error={error}>
            <Input
              autoFocus
              value={title}
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              Save name
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteFormDialog({
  form,
  onClose,
  onDeleted,
}: {
  form: FormSummary | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Keep the last form's text while the dialog animates closed.
  const [shown, setShown] = useState<FormSummary | null>(form);
  if (form && form !== shown) {
    setShown(form);
    setError(null);
  }
  const count = shown?.responseCount ?? 0;

  const guard = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (shown) void guard(() => exportAnswers(shown));
  };

  return (
    <Dialog open={!!form} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{shown?.title}”?</DialogTitle>
          <DialogDescription>
            This deletes the form
            {count ? `, its ${plural(count, "response")}` : ""} and its
            settings. The link stops working. You can’t undo this.
          </DialogDescription>
        </DialogHeader>
        {count ? (
          <Banner
            icon={Download}
            className="max-sm:hidden"
            action={
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={save}
              >
                Export CSV
              </Button>
            }
          >
            Keep the answers first
          </Banner>
        ) : null}
        <FieldError className="mt-0">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {count ? (
            <Button
              variant="secondary"
              className="sm:hidden"
              disabled={busy}
              onClick={save}
            >
              Export answers first
            </Button>
          ) : null}
          <Button
            variant="destructive"
            disabled={busy}
            onClick={() =>
              void guard(async () => {
                if (!form) return;
                await api.forms.remove(form.id);
                onDeleted();
                onClose();
              })
            }
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            Delete form
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
