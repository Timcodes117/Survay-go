"use client";

import { FolderOpen, Loader2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError } from "@/components/ui/field";
import { SearchInput } from "@/components/ui/search-input";
import {
  AssetPreview,
  AssetSkeletons,
} from "@/components/workspace/asset-items";
import { useAssetUploads } from "@/hooks/use-asset-uploads";
import { useLoad } from "@/hooks/use-load";
import { type Asset, type AssetKind, api } from "@/lib/services";
import { cn } from "@/lib/utils";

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
        variant="outline"
        className="w-full"
        onClick={() => setOpen(true)}
      >
        <FolderOpen /> Choose from Assets
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="flex flex-col gap-4 sm:max-w-[620px]"
        >
          <DialogTitle>Choose from Assets</DialogTitle>
          <Picker
            kind={kind}
            onClose={() => setOpen(false)}
            onPick={(asset) => {
              onPick(asset);
              setOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function Picker({
  kind,
  onPick,
  onClose,
}: {
  kind: AssetKind;
  onPick: (asset: Asset) => void;
  onClose: () => void;
}) {
  const { data, setData, error, reload } = useLoad(api.assets.list);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Asset | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const add = useCallback(
    (asset: Asset) => {
      setData((all) => [asset, ...(all ?? [])]);
      if (asset.kind === kind && asset.url) setPicked(asset);
    },
    [setData, kind],
  );
  const { uploads, upload, dismiss } = useAssetUploads(add);
  const uploading = uploads.some((item) => !item.error);
  const failed = uploads.find((item) => item.error);

  useEffect(() => {
    if (failed && uploading) dismiss(failed.id);
  }, [failed, uploading, dismiss]);

  const usable = data?.filter((asset) => asset.kind === kind && asset.url);
  const shown = usable?.filter((asset) =>
    asset.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <div className="flex gap-2">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search assets"
          className="flex-1"
        />
        <Button
          variant="outline"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
          Upload
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept={`${kind}/*`}
          hidden
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void upload(files);
          }}
        />
      </div>
      <FieldError className="mt-0">
        {failed ? `${failed.name}: ${failed.error}` : error}
      </FieldError>
      {error ? (
        <Button
          variant="outline"
          className="self-center"
          onClick={() => void reload()}
        >
          Try again
        </Button>
      ) : shown?.length === 0 ? (
        <EmptyState
          size="sm"
          illustration={usable?.length ? "empty-search" : "empty-assets"}
          title={
            usable?.length ? `No files match “${query.trim()}”` : "Nothing yet"
          }
        >
          {usable?.length
            ? "Check the spelling, or upload a new file."
            : `Upload ${kind === "video" ? "a video" : "an image"} to use it here and in other forms.`}
        </EmptyState>
      ) : (
        <div className="-m-1 grid max-h-[min(380px,50dvh)] grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-4">
          {shown ? (
            shown.map((asset) => {
              const on = picked?.id === asset.id;
              return (
                <button
                  key={asset.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(asset)}
                  onDoubleClick={() => onPick(asset)}
                  className={cn(
                    "min-w-0 rounded-[14px] p-1.5 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    on
                      ? "bg-primary-soft inset-ring-2 inset-ring-primary"
                      : "hover:bg-muted",
                  )}
                >
                  <AssetPreview asset={asset} />
                  <span className="block truncate px-1 pt-1.5 pb-0.5 font-medium">
                    {asset.name}
                  </span>
                </button>
              );
            })
          ) : (
            <AssetSkeletons count={4} />
          )}
        </div>
      )}
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!picked}
          className="max-w-full"
          onClick={() => picked && onPick(picked)}
        >
          <span className="truncate">
            {picked ? `Use ${picked.name}` : "Use this file"}
          </span>
        </Button>
      </DialogFooter>
    </>
  );
}
