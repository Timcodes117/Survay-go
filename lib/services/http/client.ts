import { ServiceError } from "../types";
import { idToken } from "./firebase";

/** Address of the server in `server/`. Empty means browser-only mode. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(
  /\/+$/,
  "",
);

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  /** Sent as JSON, or as raw bytes when it is a File. */
  body?: unknown;
  /** "none" skips sign-in entirely, for pages respondents open. */
  auth?: "required" | "none";
}

const CODES: ReadonlySet<string> = new Set<ServiceError["code"]>([
  "not_found",
  "forbidden",
  "invalid",
  "unauthenticated",
  "conflict",
  "unavailable",
]);

async function toError(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    error?: { code?: string; message?: string };
  } | null;
  const code = body?.error?.code ?? "";
  return new ServiceError(
    body?.error?.message ?? "Something went wrong. Please try again.",
    CODES.has(code) ? (code as ServiceError["code"]) : "unavailable",
  );
}

async function send(
  path: string,
  { method = "GET", body, auth = "required" }: RequestOptions,
  freshToken = false,
) {
  const headers: Record<string, string> = {};
  if (auth === "required") {
    const token = await idToken(freshToken);
    if (!token) {
      throw new ServiceError("Please log in again.", "unauthenticated");
    }
    headers.authorization = `Bearer ${token}`;
  }
  const isFile = body instanceof File;
  if (body !== undefined) {
    headers["content-type"] = isFile
      ? body.type || "application/octet-stream"
      : "application/json";
  }
  try {
    return await fetch(API_URL + path, {
      method,
      headers,
      body:
        body === undefined ? undefined : isFile ? body : JSON.stringify(body),
    });
  } catch {
    throw new ServiceError(
      "We can't reach Survay Go. Check your connection and try again.",
      "unavailable",
    );
  }
}

async function request(path: string, options: RequestOptions = {}) {
  let response = await send(path, options);
  if (response.status === 401 && options.auth !== "none") {
    // The token may have just expired. One fresh one, then give up.
    response = await send(path, options, true);
  }
  if (!response.ok) throw await toError(response);
  return response;
}

export async function call<T>(
  path: string,
  options?: RequestOptions,
): Promise<T> {
  const response = await request(path, options);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const callForBlob = async (path: string) => (await request(path)).blob();

/**
 * For respondents: tries without an account, and signs in only when the form
 * turns the visitor away. That keeps public forms from waiting on sign-in.
 */
export async function callPublic<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  try {
    return await call<T>(path, { ...options, auth: "none" });
  } catch (error) {
    const refused = error instanceof ServiceError && error.code === "forbidden";
    if (!refused || !(await idToken())) throw error;
    return call<T>(path, options);
  }
}

/** Escapes ids and names for use in a path or query. */
export const enc = encodeURIComponent;
