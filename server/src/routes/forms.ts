import { Hono } from "hono";
import { blankPages } from "@/lib/form/new-form";
import { SAMPLE_FORM_PAGES } from "@/lib/form/sample-form";
import { answerableFields, sampleResponses } from "@/lib/form/sample-responses";
import { DEFAULT_SETTINGS, validateSettings } from "@/lib/form/settings-rules";
import {
  type FormResponse,
  type FormSettings,
  type FormSummary,
  ServiceError,
} from "@/lib/services/types";
import { requireUser } from "../auth";
import type { AppContext, AppEnv } from "../env";
import { serveFile, sweepFiles } from "../files";
import {
  FORM_TOO_LARGE,
  isVisibility,
  MAX_COMMENTS_BYTES,
  MAX_PAGES_BYTES,
  preparePages,
  readForm,
  readSettings,
  requireForm,
  saveSettingsStatement,
} from "../forms";
import { byteLength, isObject, limit, newId, readObject, text } from "../http";
import { testWebhook } from "../webhooks";

const DAY_MS = 86_400_000;
const PAGE_SIZE = 500;
const TITLE_MAX = 200;

const titleOf = (value: unknown) => text(value, TITLE_MAX) || "Untitled form";
const readFormBody = (c: AppContext) =>
  readObject(c, MAX_PAGES_BYTES + MAX_COMMENTS_BYTES + 10_000, FORM_TOO_LARGE);

export const forms = new Hono<AppEnv>();
forms.use("/forms", requireUser);
forms.use("/forms/*", requireUser);
forms.use("/webhooks/*", requireUser);

async function createForm(
  c: AppContext,
  title: string,
  pages: unknown,
  comments = "{}",
) {
  const id = newId("frm");
  const { json, pageCount, fieldCount } = preparePages(pages);
  const now = Date.now();
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO forms (id, owner_id, title, pages, comments, page_count,
         field_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      id,
      c.var.caller.id,
      title,
      json,
      comments,
      pageCount,
      fieldCount,
      now,
      now,
    ),
    c.env.DB.prepare("INSERT INTO form_settings (form_id) VALUES (?)").bind(id),
  ]);
  return readForm(c.env, c.var.caller.id, id);
}

forms.get("/forms", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT forms.id, title, status, created_at, updated_at, forms.published_at,
       page_count, field_count,
       status = 'published' AND form_versions.pages <> forms.pages AS changed,
       (SELECT COUNT(*) FROM responses WHERE responses.form_id = forms.id
          AND submitted_at >= ?1 - retention_days * ${DAY_MS}) AS response_count
     FROM forms
     JOIN form_settings ON form_settings.form_id = forms.id
     LEFT JOIN form_versions ON form_versions.form_id = forms.id
       AND form_versions.version = forms.published_version
     WHERE owner_id = ?2 ORDER BY updated_at DESC`,
  )
    .bind(Date.now(), c.var.caller.id)
    .all<{
      id: string;
      title: string;
      status: FormSummary["status"];
      created_at: number;
      updated_at: number;
      published_at: number | null;
      page_count: number;
      field_count: number;
      changed: number | null;
      response_count: number;
    }>();
  return c.json(
    results.map(
      (row): FormSummary => ({
        id: row.id,
        title: row.title,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        publishedAt: row.published_at,
        pageCount: row.page_count,
        fieldCount: row.field_count,
        responseCount: row.response_count,
        hasUnpublishedChanges: row.changed === 1,
      }),
    ),
  );
});

forms.post("/forms", async (c) => {
  const body = await readFormBody(c);
  const title = titleOf(body.title);
  const pages =
    Array.isArray(body.pages) && body.pages.length > 0
      ? body.pages
      : body.template === "sample"
        ? SAMPLE_FORM_PAGES
        : blankPages(title);
  return c.json(await createForm(c, title, pages), 201);
});

forms.get("/forms/:id", async (c) =>
  c.json(await readForm(c.env, c.var.caller.id, c.req.param("id"))),
);

forms.patch("/forms/:id", async (c) => {
  const id = c.req.param("id");
  const body = await readFormBody(c);
  const changes: Array<[string, string | number]> = [];
  if (body.title !== undefined) changes.push(["title", titleOf(body.title)]);
  if (body.pages !== undefined) {
    const { json, pageCount, fieldCount } = preparePages(body.pages);
    changes.push(
      ["pages", json],
      ["page_count", pageCount],
      ["field_count", fieldCount],
    );
  }
  if (body.comments !== undefined) {
    const json = JSON.stringify(body.comments);
    if (!isObject(body.comments) || byteLength(json) > MAX_COMMENTS_BYTES) {
      throw new ServiceError("The comments couldn't be saved.", "invalid");
    }
    changes.push(["comments", json]);
  }
  changes.push(["updated_at", Date.now()]);
  // Column names come from the list above, never from the request.
  await c.env.DB.prepare(
    `UPDATE forms SET ${changes.map(([name]) => `${name} = ?`).join(", ")}
     WHERE id = ? AND owner_id = ?`,
  )
    .bind(...changes.map(([, value]) => value), id, c.var.caller.id)
    .run();
  return c.json(await readForm(c.env, c.var.caller.id, id));
});

forms.delete("/forms/:id", async (c) => {
  const id = c.req.param("id");
  await requireForm(c.env, c.var.caller.id, id);
  await c.env.DB.prepare("DELETE FROM forms WHERE id = ?").bind(id).run();
  c.executionCtx.waitUntil(sweepFiles(c.env));
  return c.body(null, 204);
});

forms.post("/forms/:id/duplicate", async (c) => {
  const form = await readForm(c.env, c.var.caller.id, c.req.param("id"));
  const title = `${form.title} (copy)`.slice(0, TITLE_MAX);
  return c.json(
    await createForm(c, title, form.pages, JSON.stringify(form.comments)),
    201,
  );
});

forms.post("/forms/:id/publish", async (c) => {
  const id = c.req.param("id");
  const owner = c.var.caller.id;
  const now = Date.now();
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO form_versions (form_id, version, pages, published_at)
       SELECT id, COALESCE(published_version, 0) + 1, pages, ? FROM forms
       WHERE id = ? AND owner_id = ?`,
    ).bind(now, id, owner),
    c.env.DB.prepare(
      `UPDATE forms SET status = 'published',
         published_version = COALESCE(published_version, 0) + 1,
         published_at = ?, updated_at = ?
       WHERE id = ? AND owner_id = ?`,
    ).bind(now, now, id, owner),
  ]);
  return c.json(await readForm(c.env, owner, id));
});

forms.post("/forms/:id/unpublish", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare(
    "UPDATE forms SET status = 'draft', updated_at = ? WHERE id = ? AND owner_id = ?",
  )
    .bind(Date.now(), id, c.var.caller.id)
    .run();
  return c.json(await readForm(c.env, c.var.caller.id, id));
});

// Settings

forms.get("/forms/:id/settings", async (c) => {
  const id = c.req.param("id");
  await requireForm(c.env, c.var.caller.id, id);
  return c.json((await readSettings(c.env, id)).settings);
});

/** Applies the known settings in `patch`, ignoring wrong types and extras. */
function mergeSettings(
  current: FormSettings,
  patch: Record<string, unknown>,
): FormSettings {
  const next: Record<string, unknown> = { ...current };
  for (const [key, fallback] of Object.entries(DEFAULT_SETTINGS)) {
    const value = patch[key];
    if (typeof value !== typeof fallback) continue;
    next[key] = typeof value === "string" ? value.slice(0, 10_000) : value;
  }
  if (!isVisibility(next.visibility)) next.visibility = current.visibility;
  if (next.formStyle !== "sections" && next.formStyle !== "one-at-a-time") {
    next.formStyle = current.formStyle;
  }
  for (const key of ["webhookUrl", "successRedirectUrl", "notificationEmail"]) {
    next[key] = String(next[key]).trim();
  }
  return next as unknown as FormSettings;
}

forms.patch("/forms/:id/settings", async (c) => {
  const id = c.req.param("id");
  await requireForm(c.env, c.var.caller.id, id);
  const { settings: current, webhookId } = await readSettings(c.env, id);
  const next = mergeSettings(current, await readObject(c));
  const [problem] = Object.values(validateSettings(next));
  if (problem) throw new ServiceError(problem, "invalid");

  const statements = [saveSettingsStatement(c.env, id, next)];
  const { DB } = c.env;
  if (!next.webhookUrl) {
    statements.push(
      DB.prepare("DELETE FROM webhooks WHERE form_id = ?").bind(id),
    );
  } else if (webhookId) {
    statements.push(
      DB.prepare(
        "UPDATE webhooks SET url = ?, secret = ?, headers = ? WHERE id = ?",
      ).bind(
        next.webhookUrl,
        next.webhookSecret,
        next.webhookHeaders,
        webhookId,
      ),
    );
  } else {
    statements.push(
      DB.prepare(
        `INSERT INTO webhooks (id, form_id, url, secret, headers, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).bind(
        newId("whk"),
        id,
        next.webhookUrl,
        next.webhookSecret,
        next.webhookHeaders,
        Date.now(),
      ),
    );
  }
  await DB.batch(statements);
  return c.json((await readSettings(c.env, id)).settings);
});

forms.post("/webhooks/test", async (c) => {
  await limit(c.env.STRICT_LIMIT, `webhook:${c.var.caller.id}`);
  const settings = mergeSettings(DEFAULT_SETTINGS, await readObject(c));
  return c.json(await testWebhook(settings));
});

// Responses

forms.get("/forms/:id/responses", async (c) => {
  const id = c.req.param("id");
  await requireForm(c.env, c.var.caller.id, id);
  const { settings } = await readSettings(c.env, id);
  // The cursor is the last response already sent: "<submittedAt>.<id>".
  const [before, beforeId = ""] = (c.req.query("cursor") ?? "").split(".");
  const { results } = await c.env.DB.prepare(
    `SELECT id, submitted_at, duration_sec, answers FROM responses
     WHERE form_id = ? AND submitted_at >= ? AND (submitted_at, id) < (?, ?)
     ORDER BY submitted_at DESC, id DESC LIMIT ${PAGE_SIZE}`,
  )
    .bind(
      id,
      Date.now() - settings.responseRetentionDays * DAY_MS,
      Number(before) || Number.MAX_SAFE_INTEGER,
      beforeId,
    )
    .all<{
      id: string;
      submitted_at: number;
      duration_sec: number | null;
      answers: string;
    }>();
  const last = results.at(-1);
  return c.json({
    responses: results.map(
      (row): FormResponse => ({
        id: row.id,
        formId: id,
        submittedAt: row.submitted_at,
        answers: JSON.parse(row.answers),
        ...(row.duration_sec === null ? {} : { durationSec: row.duration_sec }),
      }),
    ),
    cursor:
      last && results.length === PAGE_SIZE
        ? `${last.submitted_at}.${last.id}`
        : null,
  });
});

forms.delete("/forms/:id/responses/:responseId", async (c) => {
  const id = c.req.param("id");
  await requireForm(c.env, c.var.caller.id, id);
  await c.env.DB.prepare("DELETE FROM responses WHERE id = ? AND form_id = ?")
    .bind(c.req.param("responseId"), id)
    .run();
  c.executionCtx.waitUntil(sweepFiles(c.env));
  return c.body(null, 204);
});

forms.delete("/forms/:id/responses", async (c) => {
  const id = c.req.param("id");
  await requireForm(c.env, c.var.caller.id, id);
  await c.env.DB.prepare("DELETE FROM responses WHERE form_id = ?")
    .bind(id)
    .run();
  c.executionCtx.waitUntil(sweepFiles(c.env));
  return c.body(null, 204);
});

/** Fills the owner's form with made-up responses, for trying out Results. */
forms.post("/forms/:id/responses/sample", async (c) => {
  const id = c.req.param("id");
  const form = await readForm(c.env, c.var.caller.id, id);
  const wanted = Number((await readObject(c)).count);
  const count = Number.isInteger(wanted)
    ? Math.min(Math.max(wanted, 1), 100)
    : 40;
  const fields = answerableFields(form.publishedPages ?? form.pages);
  const created = sampleResponses(fields, count).map(
    (sample): FormResponse => ({ id: newId("rsp"), formId: id, ...sample }),
  );
  const insert = c.env.DB.prepare(
    `INSERT INTO responses (id, form_id, version, submitted_at, duration_sec, answers)
     SELECT ?, id, COALESCE(published_version, 0), ?, ?, ? FROM forms WHERE id = ?`,
  );
  await c.env.DB.batch(
    created.map((response) =>
      insert.bind(
        response.id,
        response.submittedAt,
        response.durationSec ?? null,
        JSON.stringify(response.answers),
        id,
      ),
    ),
  );
  return c.json(created, 201);
});

forms.get("/forms/:id/files/:fileId", async (c) => {
  const id = c.req.param("id");
  await requireForm(c.env, c.var.caller.id, id);
  const file = await c.env.DB.prepare(
    "SELECT id, name, type FROM response_files WHERE id = ? AND form_id = ? AND response_id IS NOT NULL",
  )
    .bind(c.req.param("fileId"), id)
    .first<{ id: string; name: string; type: string }>();
  if (!file) throw new ServiceError("This file was deleted.", "not_found");
  return serveFile(c, `answers/${file.id}`, {
    ...file,
    cache: "private, no-store",
  });
});
