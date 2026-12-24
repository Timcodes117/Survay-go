"use client";

import { Copy, ExternalLink, Link2, Trash2, Type, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Segmented } from "@/components/ui/segmented";
import {
  AddLinkDialog,
  DeleteAssetDialog,
  RenameAssetDialog,
} from "@/components/workspace/asset-dialogs";
import {
  type AssetAction,
  AssetCard,
  AssetSkeletons,
  UploadCard,
} from "@/components/workspace/asset-items";
import {
  LoadError,
  PageHeading,
  WorkspacePage,
} from "@/components/workspace/page";
import { showToast } from "@/contexts/toast";
import { useAssetUploads } from "@/hooks/use-asset-uploads";
import { useLoad } from "@/hooks/use-load";
import { type Asset, type AssetKind, api } from "@/lib/services";
import { cn } from "@/lib/utils";

type Filter = "all" | AssetKind;

const FILTERS: Array<{ value: Filter; label: string; short?: string }> = [
  { value: "all", label: "All" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
  { value: "document", label: "Documents", short: "Docs" },
  { value: "other", label: "Other" },
];

const ACTIONS = [
  { id: "open" as const, label: "Open", Icon: ExternalLink },
  { id: "copy" as const, label: "Copy link", Icon: Copy },
  { id: "rename" as const, label: "Rename", Icon: Type },
  { id: "delete" as const, label: "Delete", Icon: Trash2 },
];

const isWebLink = (asset: Asset) => /^https?:/.test(asset.url ?? "");

/** Files kept in this browser have no web address yet. */
const actionsFor = (asset: Asset) =>
  isWebLink(asset)
    ? ACTIONS
    : ACTIONS.filter(({ id }) => id === "rename" || id === "delete");

/** True while files are being dragged over the window. */
function useWindowDrop(onFiles: (files: FileList) => void) {
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) =>
      event.dataTransfer?.types.includes("Files");
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setDragging(true);
    };
    const over = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth -= 1;
      if (depth <= 0) setDragging(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      if (event.dataTransfer?.files.length) onFiles(event.dataTransfer.files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [onFiles]);
  return dragging;
}

export default function AssetsPage() {
  const { data: assets, setData, error, reload } = useLoad(api.assets.list);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<Asset | null>(null);
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const add = useCallback(
    (asset: Asset) => setData((all) => [asset, ...(all ?? [])]),
    [setData],
  );
  const { uploads, upload, dismiss } = useAssetUploads(add);
  const drop = useCallback((files: FileList) => void upload(files), [upload]);
  const dragging = useWindowDrop(drop);
  const browse = () => fileRef.current?.click();

  const filters = useMemo(
    () =>
      FILTERS.map((option) => ({
        ...option,
        count:
          option.value === "all"
            ? assets?.length
            : assets?.filter((asset) => asset.kind === option.value).length,
      })).filter((option) => option.value !== "other" || option.count),
    [assets],
  );
  const text = query.trim().toLowerCase();
  const shown = (assets ?? []).filter(
    (asset) =>
      (filter === "all" || asset.kind === filter) &&
      asset.name.toLowerCase().includes(text),
  );
  const isEmpty = assets?.length === 0 && !uploads.length;

  const onAction = (asset: Asset, action: AssetAction) => {
    if (action === "rename") setRenaming(asset);
    if (action === "delete") setDeleting(asset);
    if (!asset.url) return;
    if (action === "open") window.open(asset.url, "_blank", "noopener");
    if (action === "copy") {
      navigator.clipboard.writeText(asset.url).then(
        () => showToast("Link copied"),
        () => showToast("Your browser blocked copying the link"),
      );
    }
  };

  return (
    <WorkspacePage>
      <PageHeading
        title="Assets"
        actions={
          <>
            <Button
              variant="outline"
              className={cn("max-sm:h-11", isEmpty && "max-sm:hidden")}
              aria-label="Add link"
              onClick={() => setAdding(true)}
            >
              <Link2 /> <span className="max-sm:hidden">Add link</span>
            </Button>
            <Button
              className={cn("max-sm:h-11", isEmpty && "max-sm:hidden")}
              onClick={browse}
            >
              <Upload /> Upload
            </Button>
          </>
        }
      >
        Files you can reuse in any form.
      </PageHeading>
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          // Copy first: clearing the input empties its live FileList.
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          void upload(files);
        }}
      />

      {error && !assets ? (
        <div className="flex flex-1 flex-col sm:mt-7">
          <LoadError what="your files" onRetry={reload} />
        </div>
      ) : isEmpty ? (
        <EmptyState
          className="max-sm:my-auto sm:mt-7 sm:rounded-[28px] sm:border-[1.5px] sm:border-dashed sm:border-border-strong sm:px-6 sm:py-[72px]"
          illustration="empty-assets"
          title="No assets yet"
          actions={
            <div className="flex gap-2 max-sm:w-[280px] max-sm:flex-col max-sm:[&>button]:h-12">
              <Button onClick={browse}>
                <Upload />
                <span className="sm:hidden">Choose from phone</span>
                <span className="max-sm:hidden">Browse files</span>
              </Button>
              <Button variant="outline" onClick={() => setAdding(true)}>
                Add from a link
              </Button>
            </div>
          }
        >
          Drop logos, images, videos and documents here, then reuse them in any
          form.
        </EmptyState>
      ) : (
        <>
          <div className="mt-3.5 flex items-center justify-between gap-4 sm:mt-7">
            <Segmented
              label="Show"
              value={filter}
              onChange={setFilter}
              options={filters.map(({ value, label, short, count }) => ({
                value,
                count,
                label: short ? (
                  <>
                    <span className="sm:hidden">{short}</span>
                    <span className="max-sm:hidden">{label}</span>
                  </>
                ) : (
                  label
                ),
              }))}
            />
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search assets"
              className="w-[260px] max-md:hidden"
            />
          </div>
          {assets && !shown.length && !uploads.length ? (
            <EmptyState
              panel
              className="sm:mt-5"
              illustration="empty-search"
              title={text ? `No files match “${query.trim()}”` : "None yet"}
              actions={
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  See all files
                </Button>
              }
            >
              {text
                ? "Check the spelling, or look through all your files."
                : "You haven’t added a file like this."}
            </EmptyState>
          ) : (
            <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:mt-5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {uploads.map((item) => (
                <UploadCard
                  key={item.id}
                  upload={item}
                  onReplace={() => {
                    dismiss(item.id);
                    browse();
                  }}
                />
              ))}
              {assets ? (
                shown.map((asset) => (
                  <AssetCard
                    key={asset.id}
                    asset={asset}
                    actions={actionsFor(asset)}
                    onAction={(action) => onAction(asset, action)}
                  />
                ))
              ) : (
                <AssetSkeletons />
              )}
            </div>
          )}
        </>
      )}

      {dragging ? (
        <div className="fixed inset-0 z-40 bg-background/92 p-6 backdrop-blur-[10px]">
          <div className="grid size-full place-items-center rounded-[28px] border-2 border-dashed border-primary">
            <EmptyState illustration="loading-upload" title="Drop to upload">
              Images up to 400 KB each
            </EmptyState>
          </div>
        </div>
      ) : null}
      <AddLinkDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={add}
      />
      <RenameAssetDialog
        asset={renaming}
        onClose={() => setRenaming(null)}
        onRenamed={(next) =>
          setData(
            (all) =>
              all?.map((asset) => (asset.id === next.id ? next : asset)) ??
              null,
          )
        }
      />
      <DeleteAssetDialog
        asset={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={(gone) =>
          setData((all) => all?.filter((a) => a.id !== gone.id) ?? null)
        }
      />
    </WorkspacePage>
  );
}
