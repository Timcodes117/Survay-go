import {
  createExecutionContext,
  env as testEnv,
  waitOnExecutionContext,
} from "cloudflare:test";
import { UnsecuredJWT } from "jose";
import type { FormRecord } from "@/lib/services/types";
import type { FormField, FormPage } from "@/lib/types";
import type { Env } from "../src/env";
import worker from "../src/index";

export const env = testEnv as unknown as Env;

/** An emulator-style token for a made-up person. */
export function tokenFor(
  name: string,
  claims: Record<string, unknown> = {},
  { expired = false } = {},
) {
  const now = Math.floor(Date.now() / 1000);
  return new UnsecuredJWT({
    email: `${name}@example.com`,
    email_verified: false,
    name,
    auth_time: now,
    firebase: { sign_in_provider: "password" },
    ...claims,
  })
    .setSubject(`uid-${name}`)
    .setIssuer("https://securetoken.google.com/demo-survay-go")
    .setAudience("demo-survay-go")
    .setIssuedAt(now)
    .setExpirationTime(expired ? now - 60 : now + 3600)
    .encode();
}

interface Options {
  as?: string;
  token?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

/** Calls the Worker and waits for its background work too. */
export async function hit(
  method: string,
  path: string,
  { as, token = as && tokenFor(as), body, headers = {} }: Options = {},
) {
  const ctx = createExecutionContext();
  const response = await worker.fetch(
    new Request(`https://api.test${path}`, {
      method,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body:
        body === undefined
          ? undefined
          : body instanceof Uint8Array
            ? body
            : JSON.stringify(body),
    }),
    env,
    ctx,
  );
  await waitOnExecutionContext(ctx);
  return response;
}

export async function json<T>(method: string, path: string, options?: Options) {
  const response = await hit(method, path, options);
  // biome-ignore lint/suspicious/noExplicitAny: error bodies vary
  const data = (response.status === 204 ? null : await response.json()) as any;
  return { status: response.status, data: data as T, error: data?.error };
}

const question = (id: string, type: string, extra = {}) =>
  ({
    id,
    type,
    alias: id,
    order: 1,
    title: `Question ${id}`,
    description: "",
    ...extra,
  }) as FormField;

export const PAGES: FormPage[] = [
  {
    id: "p1",
    alias: "About you",
    order: 1,
    elements: [
      question("name", "text", { required: true }),
      question("email", "email"),
      question("size", "radio", { options: ["S", "M", "L"] }),
      question("days", "checkbox", { options: ["Mon", "Tue"] }),
      question("age", "number", { min: 18 }),
      question("cv", "file", { accept: [".pdf"], maxSizeMB: 1 }),
      question("secret", "text", { visible: false }),
    ],
  },
];

export async function publishedForm(as: string, pages = PAGES) {
  const { data: form } = await json<FormRecord>("POST", "/forms", {
    as,
    body: { title: "Shirts", pages },
  });
  await hit("POST", `/forms/${form.id}/publish`, { as });
  return form.id;
}
