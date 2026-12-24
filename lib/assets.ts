import type { AssetKind } from "@/lib/services/types";

/** Largest file accepted by the asset library. */
export const MAX_ASSET_BYTES = 10 * 1024 * 1024;

export function kindFromMime(mime: string): AssetKind {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (
    mime === "application/pdf" ||
    mime.startsWith("text/") ||
    mime.includes("document") ||
    mime.includes("sheet") ||
    mime.includes("presentation") ||
    mime.includes("msword")
  ) {
    return "document";
  }
  return "other";
}

export function kindFromUrl(url: string): AssetKind {
  const path = url.split("?")[0].toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg|avif)$/.test(path)) return "image";
  if (/\.(mp4|webm|mov)$/.test(path)) return "video";
  if (/\.(pdf|docx?|xlsx?|pptx?|txt|csv)$/.test(path)) return "document";
  if (/youtube\.com|youtu\.be|vimeo\.com/.test(url)) return "video";
  return "image";
}
