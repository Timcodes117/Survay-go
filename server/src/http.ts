import { ServiceError } from "@/lib/services/types";
import type { AppContext, Env } from "./env";

export const STATUS = {
  invalid: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  unavailable: 409,
} as const;

/** A `ServiceError` that needs a different HTTP status than its code. */
export class HttpError extends ServiceError {
  constructor(
    message: string,
    code: ServiceError["code"],
    public status: 413 | 429 | 503,
  ) {
    super(message, code);
  }
}

export const newId = (prefix: string) =>
  `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;

export const byteLength = (text: string) =>
  new TextEncoder().encode(text).byteLength;

const tooLarge = (message: string) => new HttpError(message, "invalid", 413);

/** Reads the raw body, refusing anything over `maxBytes`. */
export async function readBody(
  c: AppContext,
  maxBytes: number,
  message = "That's too much data for one request.",
): Promise<ArrayBuffer> {
  if (Number(c.req.header("content-length") ?? 0) > maxBytes) {
    throw tooLarge(message);
  }
  const reader = c.req.raw.body?.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw tooLarge(message);
    }
    chunks.push(value);
  }
  return new Blob(chunks).arrayBuffer();
}

/** Reads a JSON object body. */
export async function readObject(
  c: AppContext,
  maxBytes = 100_000,
  message?: string,
): Promise<Record<string, unknown>> {
  const text = new TextDecoder().decode(await readBody(c, maxBytes, message));
  let value: unknown;
  try {
    value = JSON.parse(text || "{}");
  } catch {
    value = null;
  }
  if (!isObject(value)) {
    throw new ServiceError("The request wasn't valid JSON.", "invalid");
  }
  return value;
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const text = (value: unknown, max = 200) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export const clientAddress = (c: AppContext) =>
  c.req.header("cf-connecting-ip") ?? "local";

export async function limit(limiter: Env["PUBLIC_LIMIT"], key: string) {
  const { success } = await limiter.limit({ key });
  if (!success) {
    throw new HttpError(
      "Too many tries. Wait a minute, then try again.",
      "unavailable",
      429,
    );
  }
}
