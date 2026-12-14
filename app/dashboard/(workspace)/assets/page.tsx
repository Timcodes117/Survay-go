"use client";

import { FolderOpen } from "lucide-react";
import { AssetsLibrary } from "@/components/workspace/assets-library";

export default function AssetsPage() {
  return (
    <div className="flex-1 p-4 sm:p-6">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex items-center gap-3">
          <FolderOpen className="size-6 text-muted-foreground" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Assets</h1>
            <p className="text-sm text-muted-foreground">
              Logos, images, videos and documents you reuse across forms.
            </p>
          </div>
        </div>
        <AssetsLibrary />
      </div>
    </div>
  );
}
