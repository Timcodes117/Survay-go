"use client";

import {
  CircleAlert,
  Ellipsis,
  File,
  FileText,
  ImageIcon,
  type LucideIcon,
  Play,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBytes } from "@/lib/format";
import type { Asset, AssetKind } from "@/lib/services";
import { cn } from "@/lib/utils";

const LOOK: Record<AssetKind, { Icon: LucideIcon; tint: string }> = {
  image: { Icon: ImageIcon, tint: "bg-[#dff1e9] text-[#0f6b5a]" },
  video: { Icon: Play, tint: "bg-[#1b1b1e] text-white" },
  document: { Icon: FileText, tint: "bg-[#f1ecfb] text-[#5b3ba6]" },
  other: { Icon: File, tint: "bg-muted text-muted-foreground" },
};

const PREVIEW =
  "grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[10px]";

/** The picture itself, or an icon on a tint for everything else. */
export function AssetPreview({
  asset,
  className,
}: {
  asset: Asset;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const { Icon, tint } = LOOK[asset.kind];
  if (asset.kind === "image" && asset.url && !broken) {
    return (
      <span className={cn(PREVIEW, "bg-muted", className)}>
        {/* biome-ignore lint/performance/noImgElement: user content, any origin */}
        <img
          src={asset.url}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="size-full object-cover"
        />
      </span>
    );
  }
  return (
    <span className={cn(PREVIEW, tint, className)}>
      <Icon className="size-7" strokeWidth={1.75} />
    </span>
  );
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** "1600 × 900 · 214 KB", "PDF · 310 KB", "Link · youtube.com". */
function describe(asset: Asset) {
  if (!asset.size && asset.url) return `Link · ${hostOf(asset.url)}`;
  const size = formatBytes(asset.size);
  if (asset.width && asset.height) {
    return `${asset.width} × ${asset.height} · ${size}`;
  }
  const type = asset.name.includes(".")
    ? asset.name.split(".").pop()?.toUpperCase()
    : null;
  return type ? `${type} · ${size}` : size;
}

export type AssetAction = "open" | "copy" | "rename" | "delete";

export function AssetCard({
  asset,
  actions,
  onAction,
}: {
  asset: Asset;
  actions: Array<{
    id: AssetAction;
    label: string;
    Icon: LucideIcon;
  }>;
  onAction: (action: AssetAction) => void;
}) {
  return (
    <figure className="min-w-0 rounded-2xl border bg-card p-2 has-data-[state=open]:ring-2 has-data-[state=open]:ring-primary">
      <AssetPreview asset={asset} />
      <figcaption className="flex justify-between gap-2 px-1 pt-2.5 pb-0.5 text-[13px] max-sm:text-xs">
        <span className="min-w-0">
          <span className="block truncate font-semibold" title={asset.name}>
            {asset.name}
          </span>
          <span className="mt-0.5 block truncate text-muted-foreground">
            {describe(asset)}
          </span>
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${asset.name}`}
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[190px]">
            {actions.map(({ id, label, Icon }) => (
              <div key={id}>
                {id === "delete" ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem
                  variant={id === "delete" ? "destructive" : "default"}
                  onSelect={() => onAction(id)}
                >
                  <Icon /> {label}
                </DropdownMenuItem>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </figcaption>
    </figure>
  );
}

export interface PendingUpload {
  id: string;
  name: string;
  error?: string;
}

/** Tile for a file on its way up, or one that didn't make it. */
export function UploadCard({
  upload,
  onReplace,
}: {
  upload: PendingUpload;
  onReplace: () => void;
}) {
  const { name, error } = upload;
  return (
    <div
      role={error ? "alert" : "status"}
      className="min-w-0 rounded-2xl border bg-card p-2"
    >
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-[10px] bg-muted px-6 max-sm:px-2">
        {error ? (
          <>
            <CircleAlert className="size-5 text-destructive" />
            <Button variant="outline" size="sm" onClick={onReplace}>
              Choose another
            </Button>
          </>
        ) : (
          <>
            <Upload className="size-5 text-primary-text" />
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
              <div className="h-full w-2/5 animate-[indeterminate_1.4s_ease-in-out_infinite] rounded-full bg-primary" />
            </div>
          </>
        )}
      </div>
      <div className="px-1 pt-2.5 pb-0.5 text-[13px] max-sm:text-xs">
        <p className="truncate font-semibold">{name}</p>
        <p
          className={cn(
            "mt-0.5",
            error ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {error ?? "Uploading"}
        </p>
      </div>
    </div>
  );
}

export function AssetSkeletons({ count = 8 }: { count?: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div
      // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
      key={index}
      aria-hidden
      className="rounded-2xl border bg-card p-2"
    >
      <Skeleton className="aspect-[4/3] rounded-[10px]" />
      <div className="px-1 pt-3 pb-1.5">
        <Skeleton className="h-3 w-[70%]" />
        <Skeleton className="mt-2 h-2.5 w-[45%]" />
      </div>
    </div>
  ));
}
