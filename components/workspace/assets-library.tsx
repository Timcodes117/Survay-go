"use client";

import {
  Check,
  Copy,
  ExternalLink,
  File,
  FileText,
  Film,
  ImageIcon,
  Link2,
  Loader2,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  type DragEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ErrorState } from "@/components/dashboard/forms-list";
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
import { formatBytes, timeAgo } from "@/lib/format";
import { type Asset, type AssetKind, api, errorMessage } from "@/lib/services";
import { MAX_ASSET_BYTES } from "@/lib/services/assets";
import { cn } from "@/lib/utils";

type Filter = "all" | AssetKind;

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
  { value: "document", label: "Documents" },
  { value: "other", label: "Other" },
];

const KIND_ICON: Record<AssetKind, typeof File> = {
  image: ImageIcon,
  video: Film,
  document: FileText,
  other: File,
};

function useAssets() {
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setError(null);
    try {
      setAssets(await api.assets.list());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { assets, setAssets, error, refresh };
}

function AssetPreview({ asset }: { asset: Asset }) {
  const [broken, setBroken] = useState(false);
  const Icon = KIND_ICON[asset.kind];
  if (asset.kind === "image" && asset.url && !broken) {
    return (
      // biome-ignore lint/performance/noImgElement: user content, any origin
      <img
        src={asset.url}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        className="size-full object-cover"
      />
    );
  }
  return <Icon className="size-8 text-muted-foreground/60" />;
}

function AddFromUrlDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (asset: Asset) => void;
}) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setUrl("");
      setName("");
      setError(null);
    }
  }, [open]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onAdded(await api.assets.addFromUrl({ url, name }));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add from a link</DialogTitle>
            <DialogDescription>
              Paste the address of an image, video or document that is already
              online.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input
              autoFocus
              aria-label="File URL"
              placeholder="https://…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <Input
              aria-label="Name (optional)"
              placeholder="Name (optional)"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="!text-white"
              disabled={saving || !url.trim()}
            >
              {saving ? <Loader2 className="animate-spin" /> : null}
              Add asset
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RenameAssetDialog({
  asset,
  onClose,
  onRenamed,
}: {
  asset: Asset | null;
  onClose: () => void;
  onRenamed: (asset: Asset) => void;
}) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (asset) {
      setName(asset.name);
      setError(null);
    }
  }, [asset]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!asset) return;
    setSaving(true);
    try {
      onRenamed(await api.assets.rename(asset.id, name));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!asset} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Rename asset</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            aria-label="Asset name"
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
          />
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="!text-white"
              disabled={saving || !name.trim()}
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

function DeleteAssetDialog({
  asset,
  onClose,
  onDeleted,
}: {
  asset: Asset | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<Asset | null>(asset);
  if (asset && asset !== shown) setShown(asset);

  const confirm = async () => {
    if (!asset) return;
    setDeleting(true);
    setError(null);
    try {
      await api.assets.remove(asset.id);
      onDeleted(asset.id);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={!!asset} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{shown?.name}”?</DialogTitle>
          <DialogDescription>
            Forms that already use this file keep their copy. You can&apos;t
            undo this.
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
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssetCard({
  asset,
  picking,
  onPick,
  onRename,
  onDelete,
}: {
  asset: Asset;
  picking: boolean;
  onPick?: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const pickable = picking && !!asset.url;
  const copy = () => {
    if (!asset.url) return;
    void navigator.clipboard
      .writeText(asset.url)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => undefined);
  };

  const body = (
    <>
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-muted/60">
        <AssetPreview asset={asset} />
      </div>
      <div className="min-w-0 space-y-0.5 pr-7 text-left">
        <p className="truncate text-sm font-medium" title={asset.name}>
          {asset.name}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {asset.size ? `${formatBytes(asset.size)} · ` : "Link · "}
          {timeAgo(asset.createdAt)}
        </p>
        {!asset.url ? (
          <p className="text-xs text-muted-foreground">
            Details only until cloud storage is on
          </p>
        ) : null}
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "group relative flex flex-col rounded-xl border bg-card transition-shadow hover:shadow-md",
        picking && !pickable && "opacity-50",
      )}
    >
      {picking ? (
        <button
          type="button"
          disabled={!pickable}
          onClick={onPick}
          className="flex flex-1 flex-col gap-2 rounded-xl p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
        >
          {body}
        </button>
      ) : (
        <div className="flex flex-1 flex-col gap-2 p-3">{body}</div>
      )}
      {picking ? null : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute bottom-3 right-2 opacity-70 group-hover:opacity-100"
              aria-label={`Actions for ${asset.name}`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            {asset.url ? (
              <>
                <DropdownMenuItem onSelect={copy}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy link"}
                </DropdownMenuItem>
                {asset.url.startsWith("http") ? (
                  <DropdownMenuItem
                    onSelect={() =>
                      window.open(asset.url ?? "", "_blank", "noopener")
                    }
                  >
                    <ExternalLink /> Open
                  </DropdownMenuItem>
                ) : null}
              </>
            ) : null}
            <DropdownMenuItem onSelect={onRename}>
              <Pencil /> Rename
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

/**
 * The workspace file library. Used on the Assets page, in the editor's
 * Assets window, and as a picker for media blocks (`onPick`).
 */
export function AssetsLibrary({
  onPick,
  kinds,
  compact = false,
}: {
  /** Turns cards into pick buttons. */
  onPick?: (asset: Asset) => void;
  /** Limit the library to these kinds (picker mode). */
  kinds?: AssetKind[];
  compact?: boolean;
}) {
  const { assets, setAssets, error, refresh } = useAssets();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState<string[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [addingUrl, setAddingUrl] = useState(false);
  const [renaming, setRenaming] = useState<Asset | null>(null);
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const picking = !!onPick;

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    setUploadErrors([]);
    setUploading((prev) => [...prev, ...list.map((f) => f.name)]);
    for (const file of list) {
      try {
        const asset = await api.assets.upload(file);
        setAssets((prev) => (prev ? [asset, ...prev] : [asset]));
      } catch (err) {
        setUploadErrors((prev) => [...prev, errorMessage(err)]);
      } finally {
        setUploading((prev) => {
          const index = prev.indexOf(file.name);
          return index < 0 ? prev : prev.filter((_, i) => i !== index);
        });
      }
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) void upload(event.dataTransfer.files);
  };

  const scoped = (assets ?? []).filter(
    (asset) => !kinds || kinds.includes(asset.kind),
  );
  const counts = scoped.reduce<Record<string, number>>(
    (acc, asset) => {
      acc[asset.kind] = (acc[asset.kind] ?? 0) + 1;
      acc.all += 1;
      return acc;
    },
    { all: 0 },
  );
  const needle = query.trim().toLowerCase();
  const visible = scoped.filter(
    (asset) =>
      (filter === "all" || asset.kind === filter) &&
      (!needle || asset.name.toLowerCase().includes(needle)),
  );
  const filters = FILTERS.filter(
    (f) => f.value === "all" || !kinds || kinds.includes(f.value as AssetKind),
  );
  const accept = kinds?.length === 1 && kinds[0] === "image" ? "image/*" : "";

  return (
    <section
      aria-label="Assets"
      className="relative space-y-4"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept || undefined}
        className="hidden"
        onChange={(event) => {
          if (event.target.files) void upload(event.target.files);
          event.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search assets"
            aria-label="Search assets"
            className="pl-9"
          />
        </div>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => setAddingUrl(true)}
          >
            <Link2 size={14} /> Add link
          </Button>
          <Button
            className="rounded-full !text-white"
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} /> Upload
          </Button>
        </div>
      </div>

      {filters.length > 2 ? (
        <div className="flex flex-wrap gap-1" role="tablist">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "rounded-full px-3 py-1 text-sm transition-colors",
                filter === f.value
                  ? "bg-muted font-semibold text-foreground"
                  : "text-muted-foreground hover:bg-muted/60",
              )}
            >
              {f.label}
              {assets ? (
                <span className="ml-1.5 text-xs text-muted-foreground">
                  {counts[f.value] ?? 0}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {uploadErrors.length ? (
        <div className="space-y-1 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {uploadErrors.map((message, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: transient list
            <p key={i}>{message}</p>
          ))}
        </div>
      ) : null}

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !assets ? (
        <div
          className={cn(
            "grid gap-3",
            compact
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
          )}
        >
          {Array.from({ length: compact ? 6 : 10 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
            <div key={i} className="space-y-2 rounded-xl border p-3">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : scoped.length === 0 && uploading.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex w-full flex-col items-center gap-3 rounded-xl border border-dashed p-12 text-center transition-colors hover:bg-muted/40",
            dragging && "bg-primary/5",
          )}
        >
          <Upload className="size-8 text-muted-foreground/60" />
          <div className="space-y-1">
            <p className="font-medium">
              {kinds?.includes("image") && kinds.length === 1
                ? "No images yet"
                : "No assets yet"}
            </p>
            <p className="text-sm text-muted-foreground">
              Drop files here or click to upload logos, images, videos and
              documents you reuse across forms. Up to{" "}
              {formatBytes(MAX_ASSET_BYTES)} each.
            </p>
          </div>
        </button>
      ) : visible.length === 0 && uploading.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {needle
            ? `No assets match “${query}”.`
            : "Nothing in this category yet."}
        </p>
      ) : (
        <div
          className={cn(
            "grid gap-3",
            compact
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
          )}
        >
          {uploading.map((name, i) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: names can repeat
              key={`${name}-${i}`}
              className="flex flex-col gap-2 rounded-xl border bg-card p-3"
            >
              <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-muted/60">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">Uploading…</p>
            </div>
          ))}
          {visible.map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              picking={picking}
              onPick={() => onPick?.(asset)}
              onRename={() => setRenaming(asset)}
              onDelete={() => setDeleting(asset)}
            />
          ))}
        </div>
      )}

      {dragging ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-primary bg-background/80">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Upload size={16} /> Drop to upload
          </p>
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Files live in this browser for now. Images up to 400 KB can be used in
        forms right away; larger files keep their details until cloud storage is
        connected.
      </p>

      <AddFromUrlDialog
        open={addingUrl}
        onClose={() => setAddingUrl(false)}
        onAdded={(asset) =>
          setAssets((prev) => (prev ? [asset, ...prev] : [asset]))
        }
      />
      <RenameAssetDialog
        asset={renaming}
        onClose={() => setRenaming(null)}
        onRenamed={(updated) =>
          setAssets((prev) =>
            prev ? prev.map((a) => (a.id === updated.id ? updated : a)) : prev,
          )
        }
      />
      <DeleteAssetDialog
        asset={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={(id) =>
          setAssets((prev) => (prev ? prev.filter((a) => a.id !== id) : prev))
        }
      />
    </section>
  );
}
