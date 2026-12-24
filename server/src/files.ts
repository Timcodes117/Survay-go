import type { AppContext, Env } from "./env";

const DAY_MS = 86_400_000;
const SWEEP_SIZE = 500;

/**
 * Deletes answer files that no longer belong to a response: ones whose form
 * or response was deleted, and uploads that were never submitted.
 */
export async function sweepFiles(env: Env) {
  for (let round = 0; round < 20; round += 1) {
    const { results } = await env.DB.prepare(
      `SELECT id FROM response_files
       WHERE response_id IS NULL AND (attached = 1 OR form_id IS NULL OR created_at < ?)
       LIMIT ${SWEEP_SIZE}`,
    )
      .bind(Date.now() - DAY_MS)
      .all<{ id: string }>();
    if (results.length === 0) return;
    const ids = results.map((file) => file.id);
    // Bytes first: if this fails, the rows are still there to try again.
    await env.FILES.delete(ids.map((id) => `answers/${id}`));
    await env.DB.prepare(
      "DELETE FROM response_files WHERE id IN (SELECT value FROM json_each(?))",
    )
      .bind(JSON.stringify(ids))
      .run();
    if (ids.length < SWEEP_SIZE) return;
  }
}

/** Types a browser can show without running anything inside them. */
const INLINE = /^(image\/|video\/|audio\/|application\/pdf$)/;

/** Streams a stored file, including the part requests video players make. */
export async function serveFile(
  c: AppContext,
  key: string,
  { name, type, cache }: { name: string; type: string; cache: string },
) {
  const wantsRange = c.req.header("range") !== undefined;
  const object = await c.env.FILES.get(key, {
    range: c.req.raw.headers,
    onlyIf: c.req.raw.headers,
  });
  if (!object) return c.notFound();
  const headers = new Headers({
    "content-type": type,
    "content-disposition": `${INLINE.test(type) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16)}`)}`,
    "cache-control": cache,
    etag: object.httpEtag,
    "accept-ranges": "bytes",
    // Uploaded files are untrusted: never let one run as a page.
    "x-content-type-options": "nosniff",
    "content-security-policy":
      "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    "cross-origin-resource-policy": "cross-origin",
  });
  if (!("body" in object)) return new Response(null, { status: 304, headers });
  const range = object.range as
    | { offset?: number; length?: number }
    | undefined;
  if (wantsRange && range) {
    const start = range.offset ?? 0;
    const length = range.length ?? object.size - start;
    headers.set(
      "content-range",
      `bytes ${start}-${start + length - 1}/${object.size}`,
    );
    headers.set("content-length", String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set("content-length", String(object.size));
  return new Response(object.body, { headers });
}
