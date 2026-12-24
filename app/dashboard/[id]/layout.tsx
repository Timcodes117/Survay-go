"use client";

import { AlertCircle, ArrowLeft, RotateCw, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type React from "react";
import { useEffect } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { PageLoading } from "@/components/auth/require-auth";
import BuildPanel from "@/components/chat/build-panel";
import ChatPanel from "@/components/chat/panel";
import { PlanningWindow } from "@/components/chat/planning-window";
import { EditorHeader } from "@/components/editor/editor-header";
import Tabs from "@/components/form/tabs";
import PropertiesPanel from "@/components/inspector/properties-panel";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useApp } from "@/contexts/app";
import { useChat } from "@/contexts/chat";
import {
  FormWorkspaceProvider,
  useFormWorkspace,
} from "@/contexts/form-workspace";
import { usePlanner } from "@/contexts/planner";
import { useUndoShortcuts } from "@/hooks/use-undo-shortcuts";
import { cn } from "@/lib/utils";

const SMALL_SCREEN = "(max-width: 1023px)";

/**
 * Properties / AI side panel. A fixed column on large screens; on phones and
 * tablets a slide-over opened from the header (or by selecting an element).
 */
function RightRail() {
  const rightPanelTab = useApp((s) => s.rightPanelTab);
  const selectedElementId = useApp((s) => s.selectedElementId);
  const open = useApp((s) => s.mobilePanelOpen);
  const setOpen = useApp((s) => s.setMobilePanelOpen);
  const building = usePlanner(
    (s) => s.phase === "building" || s.phase === "done",
  );

  useEffect(() => {
    if (
      selectedElementId &&
      rightPanelTab === "properties" &&
      window.matchMedia(SMALL_SCREEN).matches
    ) {
      setOpen(true);
    }
  }, [selectedElementId, rightPanelTab, setOpen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close side panel"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
        />
      ) : null}
      <div
        className={cn(
          "flex min-h-0 flex-col overflow-hidden border-l bg-background",
          "max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-40 max-lg:w-[min(380px,100vw)] max-lg:shadow-2xl max-lg:transition-[transform,visibility] max-lg:duration-200",
          open
            ? "max-lg:translate-x-0"
            : "max-lg:invisible max-lg:translate-x-full",
          "lg:w-[350px] lg:min-w-[350px]",
        )}
      >
        <div className="flex items-center justify-between border-b px-3 py-1.5 lg:hidden">
          <p className="text-xs font-medium text-muted-foreground">
            {rightPanelTab === "properties" ? "Properties" : "AI assistant"}
          </p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close side panel"
            className="flex size-8 items-center justify-center rounded-full hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 h-full w-full overflow-hidden">
          {rightPanelTab === "properties" ? (
            <PropertiesPanel />
          ) : building ? (
            <BuildPanel />
          ) : (
            <ChatPanel />
          )}
        </div>
      </div>
    </>
  );
}

function FormLoadError() {
  const { loadError, reload } = useFormWorkspace();
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="max-w-sm space-y-4 text-center">
        <AlertCircle className="mx-auto size-8 text-muted-foreground" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">
            We couldn&apos;t open this form
          </h2>
          <p className="text-sm text-muted-foreground">{loadError}</p>
        </div>
        <div className="flex justify-center gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/dashboard">
              <ArrowLeft size={14} /> All forms
            </Link>
          </Button>
          <Button className="rounded-full !text-white" onClick={reload}>
            <RotateCw size={14} /> Try again
          </Button>
        </div>
      </div>
    </div>
  );
}

function FormShell({ children }: { children: React.ReactNode }) {
  const { formId, loadState } = useFormWorkspace();
  const hydrateChat = useChat((s) => s.hydrate);
  const resetPlanner = usePlanner((s) => s.reset);
  useUndoShortcuts();

  useEffect(() => {
    void hydrateChat(formId);
    resetPlanner();
    // "Plan with AI" from the dashboard lands here with ?plan=1.
    const url = new URL(window.location.href);
    if (url.searchParams.get("plan") === "1") {
      url.searchParams.delete("plan");
      window.history.replaceState(window.history.state, "", url);
      usePlanner.getState().openWindow("type");
    }
    // Leaving the form stops any build so it can't write into the next one.
    return () => resetPlanner();
  }, [formId, hydrateChat, resetPlanner]);

  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex h-full min-h-0 flex-col overflow-hidden">
        <EditorHeader />
        {loadState === "loading" ? (
          <PageLoading illustration="loading-form" title="Opening form" />
        ) : loadState === "error" ? (
          <FormLoadError />
        ) : (
          <div className="flex min-h-0 flex-1 flex-row w-full !p-0 overflow-hidden">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto pt-0">
              <div className="relative isolate flex min-w-0 flex-1 flex-col w-full overflow-hidden">
                <Tabs />
                {children}
              </div>
            </div>
            <RightRail />
            <PlanningWindow />
          </div>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function FormWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ id: string }>();
  const formId = params.id;

  return (
    <FormWorkspaceProvider key={formId} formId={formId}>
      <FormShell>{children}</FormShell>
    </FormWorkspaceProvider>
  );
}
