"use client";

import { IconCoins } from "@tabler/icons-react";
import {
  AlertCircle,
  Check,
  ChevronsUpDown,
  Cloud,
  Copy,
  ExternalLink,
  Eye,
  FileDown,
  Loader2,
  PanelRight,
  Redo2,
  Rocket,
  Undo2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GoogleImportDialog } from "@/components/import/google-import-dialog";
import { ThemeToggleButtons } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useApp } from "@/contexts/app";
import { useChat } from "@/contexts/chat";
import { type SaveState, useFormWorkspace } from "@/contexts/form-workspace";
import { usePlanner } from "@/contexts/planner";
import { errorMessage } from "@/lib/services";

function EditableTitle() {
  const { meta, rename } = useFormWorkspace();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const title = meta?.title ?? "untitled";

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commit = async () => {
    setEditing(false);
    const next = draft.trim();
    if (next && next !== title) await rename(next).catch(() => undefined);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        aria-label="Form title"
        value={draft}
        maxLength={120}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className="h-7 w-[220px] rounded-md border bg-background px-2 text-sm font-medium outline-none focus:ring-1 focus:ring-ring"
      />
    );
  }

  return (
    <button
      type="button"
      title="Rename form"
      onClick={() => {
        setDraft(title);
        setEditing(true);
      }}
      className="max-w-[140px] truncate rounded-md px-1 text-sm font-medium hover:bg-muted sm:max-w-[260px]"
    >
      {title}
    </button>
  );
}

const SAVE_LABEL: Record<SaveState, string> = {
  idle: "All changes saved",
  pending: "Unsaved changes",
  saving: "Saving…",
  saved: "Saved",
  error: "Couldn't save",
};

function SaveIndicator() {
  const { saveState, saveError, saveNow } = useFormWorkspace();
  const icon =
    saveState === "saving" ? (
      <Loader2 className="size-3.5 animate-spin" />
    ) : saveState === "error" ? (
      <AlertCircle className="size-3.5 text-destructive" />
    ) : saveState === "pending" ? (
      <Cloud className="size-3.5" />
    ) : (
      <Check className="size-3.5" />
    );
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => saveState === "error" && void saveNow()}
          className="flex items-center gap-1 text-xs text-muted-foreground"
          aria-live="polite"
        >
          {icon}
          <span className="hidden xl:inline">{SAVE_LABEL[saveState]}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {saveState === "error"
          ? `${saveError ?? "Save failed"}. Click to retry.`
          : `${SAVE_LABEL[saveState]} (stored in this browser)`}
      </TooltipContent>
    </Tooltip>
  );
}

function PublishMenu() {
  const { formId, meta, publish, unpublish } = useFormWorkspace();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const isPublished = meta?.status === "published";

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await action();
      flash(done);
    } catch (error) {
      flash(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const publicUrl = () => `${window.location.origin}/forms/${formId}`;

  return (
    <div className="relative">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={"default"}
            className="rounded-full min-h-4 !text-white "
            disabled={busy || !meta}
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : null}
            {isPublished
              ? meta?.hasUnpublishedChanges
                ? "Update"
                : "Published"
              : "Publish"}{" "}
            <ChevronsUpDown size={14} />{" "}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            {isPublished
              ? meta?.hasUnpublishedChanges
                ? "Live, with unpublished changes"
                : "Live and accepting responses"
              : "Draft: only you can see it"}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {!isPublished || meta?.hasUnpublishedChanges ? (
            <DropdownMenuItem
              onSelect={() =>
                run(publish, isPublished ? "Changes published" : "Form is live")
              }
            >
              <Rocket /> {isPublished ? "Publish changes" : "Publish form"}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onSelect={() => window.open(`/forms/${formId}?preview=1`, "_blank")}
          >
            <Eye /> Preview draft
          </DropdownMenuItem>
          {isPublished ? (
            <>
              <DropdownMenuItem
                onSelect={() => window.open(`/forms/${formId}`, "_blank")}
              >
                <ExternalLink /> Open live form
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() =>
                  run(
                    () => navigator.clipboard.writeText(publicUrl()),
                    "Link copied",
                  )
                }
              >
                <Copy /> Copy public link
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => run(unpublish, "Form unpublished")}
              >
                <XCircle /> Unpublish
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {notice ? (
        <output className="absolute right-0 top-full z-50 mt-2 whitespace-nowrap rounded-md border bg-popover px-3 py-1.5 text-xs shadow-md">
          {notice}
        </output>
      ) : null}
    </div>
  );
}

/** Opens the properties / AI panel, which is a slide-over below lg. */
function SidePanelToggle() {
  const open = useApp((s) => s.mobilePanelOpen);
  const setOpen = useApp((s) => s.setMobilePanelOpen);
  const building = usePlanner((s) => s.phase === "building");
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative rounded-full lg:hidden"
      onClick={() => setOpen(!open)}
      aria-label={open ? "Close side panel" : "Open AI and properties panel"}
      aria-expanded={open}
    >
      <PanelRight size={16} />
      {building ? (
        <span className="absolute right-1.5 top-1.5 size-2 animate-pulse rounded-full bg-primary" />
      ) : null}
    </Button>
  );
}

function ImportButton() {
  const [open, setOpen] = useState(false);
  const pageCount = useApp((s) => s.formPages.length);
  const setFormPages = useApp((s) => s.setFormPages);
  const focusPage = useApp((s) => s.focusFormPageInEditor);
  const undo = useApp((s) => s.undo);

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            className="rounded-full min-h-4"
            onClick={() => setOpen(true)}
            aria-label="Import from Google Forms"
          >
            <FileDown size={14} />
            <span className="hidden 2xl:inline">Import</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Import from Google Forms</TooltipContent>
      </Tooltip>
      <GoogleImportDialog
        open={open}
        onOpenChange={setOpen}
        target={{
          mode: "into-form",
          pageCount,
          onImport: (pages, how) => {
            setFormPages((prev) =>
              how === "replace"
                ? pages
                : [
                    ...prev,
                    ...pages.map((page, i) => ({
                      ...page,
                      order: prev.length + i + 1,
                    })),
                  ],
            );
            if (pages[0]) focusPage(pages[0].id);
          },
          onUndo: undo,
        }}
      />
    </>
  );
}

export function EditorHeader() {
  const undo = useApp((s) => s.undo);
  const redo = useApp((s) => s.redo);
  const canUndo = useApp((s) => s.canUndo);
  const canRedo = useApp((s) => s.canRedo);
  const credits = useChat((s) => s.credits);
  const { loadState } = useFormWorkspace();
  const ready = loadState === "ready";

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
      <div className="flex min-w-0 items-center gap-2 pl-3 sm:px-4">
        <SidebarTrigger className="-ml-1" />
        <div className="h-4 w-px shrink-0 bg-sidebar-border" />
        <h1 className="text-lg font-semibold flex min-w-0 items-center gap-3">
          <Link href="/dashboard" className="hidden hover:underline md:inline">
            Dashboard
          </Link>{" "}
          <span className="hidden md:inline">/</span>{" "}
          {ready ? (
            <EditableTitle />
          ) : loadState === "loading" ? (
            <Skeleton className="h-5 w-32" />
          ) : (
            <span className="text-sm font-medium text-muted-foreground">
              Form unavailable
            </span>
          )}
        </h1>
        {ready ? <SaveIndicator /> : null}
      </div>

      <div className="flex shrink-0 items-center gap-1 pr-3 sm:gap-2 sm:px-4">
        {ready ? (
          <>
            <div className="hidden items-center gap-2 px-4 md:flex">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={"ghost"}
                    className="rounded-full min-h-4"
                    onClick={undo}
                    disabled={!canUndo}
                    aria-label="Undo"
                  >
                    <Undo2 size={14} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Undo (Ctrl/Cmd + Z)
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={"ghost"}
                    className="rounded-full min-h-4"
                    onClick={redo}
                    disabled={!canRedo}
                    aria-label="Redo"
                  >
                    <Redo2 size={14} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Redo (Ctrl/Cmd + Shift + Z)
                </TooltipContent>
              </Tooltip>
              <ImportButton />
            </div>
            <div className="hidden h-4 w-px bg-sidebar-border md:block" />

            <div className="hidden items-center gap-2 px-4 xl:flex">
              <IconCoins size={20} />
              <p className="text-sm">AI Credits: {credits ?? "–"}</p>
            </div>
            <PublishMenu />
            <SidePanelToggle />
            <div className="hidden h-4 w-px bg-sidebar-border sm:block" />
          </>
        ) : null}

        <div className="hidden sm:block">
          <ThemeToggleButtons />
        </div>
      </div>
    </header>
  );
}
