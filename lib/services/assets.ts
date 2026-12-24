import { localAuthService } from "./auth";
import { readForms } from "./form-store";
import { delay, makeId, readJson, writeJson } from "./storage";
import {
  type Asset,
  type AssetKind,
  type AssetUse,
  ServiceError,
} from "./types";

/**
 * Workspace asset library. The Cloudflare version uploads to R2 (a signed
 * PUT URL from the Worker) and stores the row in D1.
 */
export interface AssetsService {
  list(): Promise<Asset[]>;
  upload(file: File): Promise<Asset>;
  /** Adds an asset that already lives at a public URL. */
  addFromUrl(input: { url: string; name?: string }): Promise<Asset>;
  rename(id: string, name: string): Promise<Asset>;
  remove(id: string): Promise<void>;
  /** Forms that show this asset, to warn before deleting it. */
  usage(id: string): Promise<AssetUse[]>;
}

/** Largest file accepted by the library. */
export const MAX_ASSET_BYTES = 10 * 1024 * 1024;
/** Largest image. They are kept as data URLs until R2 uploads exist. */
export const MAX_IMAGE_BYTES = 400 * 1024;

const KEY = "assets";

const readAll = () => readJson<Record<string, Asset>>(KEY, {});

async function requireUserId() {
  const user = await localAuthService.getCurrentUser();
  if (!user) throw new ServiceError("Please log in again.", "unauthenticated");
  return user.id;
}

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

function kindFromUrl(url: string): AssetKind {
  const path = url.split("?")[0].toLowerCase();
  if (/\.(png|jpe?g|gif|webp|svg|avif)$/.test(path)) return "image";
  if (/\.(mp4|webm|mov)$/.test(path)) return "video";
  if (/\.(pdf|docx?|xlsx?|pptx?|txt|csv)$/.test(path)) return "document";
  if (/youtube\.com|youtu\.be|vimeo\.com/.test(url)) return "video";
  return "image";
}

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });

/** Pixel size of an image, or nothing if the browser can't read it. */
const imageSize = (src: string) =>
  new Promise<{ width?: number; height?: number }>((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve({});
    image.src = src;
  });

function save(asset: Asset) {
  const all = readAll();
  all[asset.id] = asset;
  try {
    writeJson(KEY, all);
  } catch {
    throw new ServiceError(
      "This browser is out of space for local files. Delete a few assets and try again.",
      "unavailable",
    );
  }
  return asset;
}

async function requireOwned(id: string) {
  const userId = await requireUserId();
  const asset = readAll()[id];
  if (!asset || asset.ownerId !== userId) {
    throw new ServiceError("This asset was deleted.", "not_found");
  }
  return asset;
}

export const localAssetsService: AssetsService = {
  async list() {
    const userId = await requireUserId();
    await delay();
    return Object.values(readAll())
      .filter((asset) => asset.ownerId === userId)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  async upload(file) {
    const ownerId = await requireUserId();
    if (file.size > MAX_ASSET_BYTES) {
      throw new ServiceError("Too big. Keep files under 10 MB.", "invalid");
    }
    const kind = kindFromMime(file.type);
    if (kind === "image" && file.size > MAX_IMAGE_BYTES) {
      throw new ServiceError("Too big. Keep images under 400 KB.", "invalid");
    }
    const url = kind === "image" ? await readDataUrl(file) : null;
    await delay(300);
    return save({
      id: makeId("ast"),
      ownerId,
      name: file.name,
      kind,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      url,
      ...(url ? await imageSize(url) : {}),
      createdAt: Date.now(),
    });
  },

  async usage(id) {
    const asset = await requireOwned(id);
    const { url } = asset;
    if (!url) return [];
    const needle = JSON.stringify(url);
    return Object.values(readForms())
      .filter(
        (form) =>
          form.ownerId === asset.ownerId &&
          (JSON.stringify(form.pages).includes(needle) ||
            JSON.stringify(form.publishedPages).includes(needle)),
      )
      .map(({ id: formId, title, status }) => ({ formId, title, status }));
  },

  async addFromUrl({ url, name }) {
    const ownerId = await requireUserId();
    let parsed: URL;
    try {
      parsed = new URL(url.trim());
    } catch {
      throw new ServiceError(
        "Use a full address that starts with https://",
        "invalid",
      );
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new ServiceError(
        "Use a full address that starts with https://",
        "invalid",
      );
    }
    const fallbackName =
      decodeURIComponent(parsed.pathname.split("/").pop() || "") ||
      parsed.hostname;
    await delay();
    return save({
      id: makeId("ast"),
      ownerId,
      name: name?.trim() || fallbackName,
      kind: kindFromUrl(parsed.href),
      mimeType: "",
      size: 0,
      url: parsed.href,
      createdAt: Date.now(),
    });
  },

  async rename(id, name) {
    const asset = await requireOwned(id);
    const trimmed = name.trim();
    if (!trimmed) throw new ServiceError("Give the asset a name.", "invalid");
    await delay();
    return save({ ...asset, name: trimmed.slice(0, 120) });
  },

  async remove(id) {
    await requireOwned(id);
    const all = readAll();
    delete all[id];
    writeJson(KEY, all);
    await delay();
  },
};
