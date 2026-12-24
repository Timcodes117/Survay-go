"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { NewFormProvider } from "@/components/dashboard/new-form";
import { OfflineBanner } from "@/components/offline-banner";
import { WorkspaceHeader } from "@/components/workspace/header";
import { SearchDialog } from "@/components/workspace/search-dialog";

/** Shell for the workspace pages (forms list, recents, account…). */
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey))
        return;
      event.preventDefault();
      setSearching((open) => !open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <NewFormProvider>
      <div className="flex min-h-svh flex-col">
        <WorkspaceHeader onSearch={() => setSearching(true)} />
        <OfflineBanner />
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
      <SearchDialog open={searching} onOpenChange={setSearching} />
    </NewFormProvider>
  );
}
