import { isHttpUrl } from "@/lib/form/settings-rules";
import type { AnswerValue, FormSettings } from "@/lib/services/types";
import type { FormPage } from "@/lib/types";
import { questionsOf } from "./answers";
import type { Env } from "./env";

const MINUTE = 60_000;
/** Wait after each failed try. The last one lands about a day after the first. */
const RETRY_AFTER = [5, 15, 60, 180, 360, 720].map((m) => m * MINUTE);
/** How long a try may run before another run is allowed to pick it up. */
const LEASE_MS = 2 * MINUTE;
const TIMEOUT_MS = 10_000;

interface Target {
  url: string;
  secret: string;
  headers: string;
}

const hex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

/** HMAC-SHA256 of "<timestamp>.<body>", so old requests can't be replayed. */
export async function sign(secret: string, timestamp: number, body: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${timestamp}.${body}`),
  );
  return `t=${timestamp},v1=${hex(mac)}`;
}

/** POSTs one signed event. Never throws: `result` says what happened. */
async function send(target: Target, id: string, event: object) {
  try {
    const body = JSON.stringify(event);
    const headers = new Headers(
      target.headers.trim() ? JSON.parse(target.headers) : {},
    );
    headers.set("content-type", "application/json");
    headers.set("user-agent", "SurvayGo-Webhooks/1");
    headers.set("x-survay-delivery", id);
    headers.set(
      "x-survay-signature",
      await sign(target.secret, Math.floor(Date.now() / 1000), body),
    );
    const response = await fetch(target.url, {
      method: "POST",
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.body?.cancel();
    return {
      ok: response.ok,
      result: `${response.status} ${response.statusText}`.trim(),
    };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return {
      ok: false,
      result: timedOut ? "No answer in time" : "No connection",
    };
  }
}

export async function testWebhook(
  settings: FormSettings,
): Promise<{ ok: boolean; message: string }> {
  if (!isHttpUrl(settings.webhookUrl)) {
    return { ok: false, message: "The endpoint URL isn't valid." };
  }
  if (!settings.webhookSecret.trim()) {
    return { ok: false, message: "Add a signing secret first." };
  }
  const { ok, result } = await send(
    {
      url: settings.webhookUrl,
      secret: settings.webhookSecret,
      headers: settings.webhookHeaders,
    },
    `test_${crypto.randomUUID()}`,
    { type: "test", createdAt: Date.now() },
  );
  return ok
    ? { ok, message: `Your endpoint answered ${result}.` }
    : { ok, message: `The test didn't get through: ${result}.` };
}

interface DueRow extends Target {
  id: string;
  attempts: number;
  form_id: string;
  title: string;
  response_id: string;
  submitted_at: number;
  duration_sec: number | null;
  answers: string;
  pages: string | null;
}

function eventFor(row: DueRow) {
  const answers: Record<string, AnswerValue> = JSON.parse(row.answers);
  const pages: FormPage[] = row.pages ? JSON.parse(row.pages) : [];
  const questions = questionsOf(pages);
  return {
    type: "response.created",
    form: { id: row.form_id, title: row.title },
    response: {
      id: row.response_id,
      submittedAt: row.submitted_at,
      durationSec: row.duration_sec,
      answers: Object.entries(answers).map(([id, value]) => ({
        questionId: id,
        question: questions.get(id)?.title ?? id,
        type: questions.get(id)?.type ?? null,
        value,
      })),
    },
  };
}

/** Sends the deliveries that are due: one response's, or everyone's. */
export async function deliver(env: Env, only: { responseId?: string } = {}) {
  const now = Date.now();
  // Claiming a row pushes its next try back, so two runs never both send it.
  const { results: claimed } = await env.DB.prepare(
    `UPDATE webhook_deliveries SET attempts = attempts + 1, next_attempt_at = ?1
     WHERE id IN (
       SELECT id FROM webhook_deliveries
       WHERE next_attempt_at <= ?2 AND (?3 IS NULL OR response_id = ?3)
       ORDER BY next_attempt_at LIMIT 40)
     RETURNING id`,
  )
    .bind(now + LEASE_MS, now, only.responseId ?? null)
    .all<{ id: string }>();
  if (claimed.length === 0) return;

  const { results: due } = await env.DB.prepare(
    `SELECT d.id, d.attempts, w.url, w.secret, w.headers, f.id AS form_id,
       f.title, r.id AS response_id, r.submitted_at, r.duration_sec, r.answers,
       v.pages
     FROM webhook_deliveries d
     JOIN webhooks w ON w.id = d.webhook_id
     JOIN responses r ON r.id = d.response_id
     JOIN forms f ON f.id = r.form_id
     LEFT JOIN form_versions v ON v.form_id = f.id AND v.version = r.version
     WHERE d.id IN (SELECT value FROM json_each(?))`,
  )
    .bind(JSON.stringify(claimed.map((row) => row.id)))
    .all<DueRow>();

  await Promise.all(
    due.map(async (row) => {
      const { ok, result } = await send(row, row.id, eventFor(row));
      const wait = RETRY_AFTER[row.attempts - 1];
      await env.DB.prepare(
        `UPDATE webhook_deliveries
         SET next_attempt_at = ?, last_result = ?, delivered_at = ? WHERE id = ?`,
      )
        .bind(
          ok || wait === undefined ? null : Date.now() + wait,
          result,
          ok ? Date.now() : null,
          row.id,
        )
        .run();
    }),
  );
}
