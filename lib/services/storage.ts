/**
 * Tiny localStorage wrapper used by the local (pre-backend) services.
 * Safe to import on the server: every call is a no-op without `window`.
 */

const PREFIX = "survay-go:";

const hasStorage = () =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

export function readJson<T>(key: string, fallback: T): T {
  if (!hasStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown) {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (error) {
    // Quota errors should surface as a failed save, not a crash.
    throw new Error(
      error instanceof Error ? error.message : "Could not save locally",
    );
  }
}

export function removeKey(key: string) {
  if (!hasStorage()) return;
  window.localStorage.removeItem(PREFIX + key);
}

export const makeId = (prefix: string) =>
  `${prefix}_${
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
  }`;

/** Simulated network latency so loading states are exercised locally. */
export const delay = (ms = 120) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
