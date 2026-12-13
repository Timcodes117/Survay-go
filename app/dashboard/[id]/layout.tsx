"use client";

import { AlertCircle, ArrowLeft, RotateCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type React from "react";
import { useEffect } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { FullPageSpinner } from "@/components/auth/require-auth";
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

function RightRail() {
  const rightPanelTab = useApp((s) => s.rightPanelTab);
  const building = usePlanner(
    (s) => s.phase === "building" || s.phase === "done",
  );

  return (
    <div className="flex min-h-0 w-[350px] min-w-[350px] border-l overflow-hidden">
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
  }, [formId, hydrateChat, resetPlanner]);

  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <AppSidebar />
      <SidebarInset className="flex h-full min-h-0 flex-col overflow-hidden">
        <EditorHeader />
        {loadState === "loading" ? (
          <FullPageSpinner label="Opening form…" />
        ) : loadState === "error" ? (
          <FormLoadError />
        ) : (
          <div className="flex min-h-0 flex-1 flex-row w-full !p-0 overflow-hidden">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto pt-0">
              <div className="relative flex min-w-0 flex-1 flex-col w-full overflow-hidden">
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
