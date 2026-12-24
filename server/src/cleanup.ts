import type { Env } from "./env";
import { sweepFiles } from "./files";

const DAY_MS = 86_400_000;

/** Nightly: applies retention, then clears out what nothing points at. */
export async function cleanUp(env: Env) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM responses WHERE id IN (
         SELECT responses.id FROM responses JOIN form_settings USING (form_id)
         WHERE submitted_at < ? - retention_days * ${DAY_MS})`,
    ).bind(now),
    // Someone may still have an old version open, so keep it for a week.
    env.DB.prepare(
      `DELETE FROM form_versions WHERE published_at < ?
         AND version <> (SELECT published_version FROM forms WHERE forms.id = form_id)
         AND NOT EXISTS (SELECT 1 FROM responses
           WHERE responses.form_id = form_versions.form_id
             AND responses.version = form_versions.version)`,
    ).bind(now - 7 * DAY_MS),
    env.DB.prepare(
      `DELETE FROM webhook_deliveries
       WHERE next_attempt_at IS NULL AND created_at < ?`,
    ).bind(now - 30 * DAY_MS),
  ]);
  await sweepFiles(env);
}
