"use client";

import { FolderOpen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Asset, AssetKind } from "@/lib/services";
import { AssetsLibrary } from "./assets-library";

/** "Choose from Assets" button for media blocks. */
export function AssetPickerButton({
  kind,
  onPick,
}: {
  kind: AssetKind;
  onPick: (asset: Asset) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full rounded-full"
        onClick={() => setOpen(true)}
      >
        <FolderOpen size={14} /> Choose from Assets
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[86vh] flex-col gap-0 sm:max-w-3xl">
          <DialogHeader className="mb-4 shrink-0 pr-8">
            <DialogTitle>
              Choose {kind === "video" ? "a video" : "an image"}
            </DialogTitle>
            <DialogDescription>
              Pick from your library or upload a new file.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <AssetsLibrary
              compact
              kinds={[kind]}
              onPick={(asset) => {
                onPick(asset);
                setOpen(false);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
