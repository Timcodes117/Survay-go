import { Hono } from "hono";
import { validateAnswer } from "@/lib/form/respondent";
import { DEFAULT_SETTINGS } from "@/lib/form/settings-rules";
import {
  type FileAnswer,
  type FormResponse,
  type PublicForm,
  ServiceError,
} from "@/lib/services/types";
import { checkAnswers, isFileField, questionsOf } from "../answers";
import { optionalCaller } from "../auth";
import type { AppContext, AppEnv } from "../env";
import { openForm, readForm, readSettings } from "../forms";
import {
  clientAddress,
  isObject,
  limit,
  newId,
  readBody,
  readObject,
  text,
} from "../http";
import { deliver } from "../webhooks";

const MB = 1024 * 1024;
/** Hard ceiling. Each question can set a lower one. */
const MAX_UPLOAD_BYTES = 25 * MB;

/** What respondents use. No account needed unless the form asks for one. */
export const publicForms = new Hono<AppEnv>();

const callerId = async (c: AppContext) => (await optionalCaller(c))?.id ?? null;

publicForms.get("/public/forms/:id", async (c) => {
  const id = c.req.param("id");
  const caller = await callerId(c);

  if (c.req.query("preview") === "1" && caller) {
    const draft = await readForm(c.env, caller, id).catch(() => null);
    if (draft) {
      const { settings } = await readSettings(c.env, id);
      return c.json({
        id,
        title: draft.title,
        pages: draft.pages,
        acceptingResponses: settings.acceptingResponses,
        thankYouMessage: settings.thankYouMessage,
        successRedirectUrl: settings.successRedirectUrl,
        formStyle: settings.formStyle,
        isPreview: true,
      } satisfies PublicForm);
    }
  }

  const form = await openForm(c.env, id, caller);
  const settings = { ...DEFAULT_SETTINGS, ...form.settings };
  return c.json({
    id,
    title: form.title,
    // A closed form shows only its name.
    pages: form.accepting ? form.pages : [],
    acceptingResponses: form.accepting,
    thankYouMessage: settings.thankYouMessage,
    successRedirectUrl: settings.successRedirectUrl,
    formStyle: settings.formStyle,
    isPreview: false,
    version: form.version,
  } satisfies PublicForm);
});

async function openForAnswers(c: AppContext, id: string, version?: number) {
  await limit(c.env.PUBLIC_LIMIT, `answer:${id}:${clientAddress(c)}`);
  const form = await openForm(c.env, id, await callerId(c), version);
  if (!form.accepting) {
    throw new ServiceError(
      "This form is closed to new responses.",
      "unavailable",
    );
  }
  return form;
}

/** Takes one file ahead of the answers. Its bytes are the request body. */
publicForms.post("/public/forms/:id/uploads", async (c) => {
  const id = c.req.param("id");
  const form = await openForAnswers(
    c,
    id,
    Number(c.req.query("version")) || undefined,
  );
  const field = questionsOf(form.pages).get(c.req.query("field") ?? "");
  if (!field || !isFileField(field)) {
    throw new ServiceError("This question doesn't take files.", "invalid");
  }
  const fieldMax =
    "maxSizeMB" in field && field.maxSizeMB
      ? field.maxSizeMB * MB
      : MAX_UPLOAD_BYTES;
  const maxBytes = Math.min(fieldMax, MAX_UPLOAD_BYTES);
  const bytes = await readBody(
    c,
    maxBytes,
    `The file is larger than ${Math.round((maxBytes / MB) * 10) / 10}MB.`,
  );
  const name = text(c.req.query("name"), 255) || "file";
  const type =
    text(c.req.header("content-type"), 100) || "application/octet-stream";
  const problem =
    bytes.byteLength === 0
      ? "This file is empty."
      : validateAnswer(field, new File([bytes], name, { type }));
  if (problem) throw new ServiceError(problem, "invalid");

  const fileId = newId("fil");
  // The row goes first, so the nightly clean-up always knows about the bytes.
  await c.env.DB.prepare(
    `INSERT INTO response_files (id, form_id, field_id, name, size, type, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(fileId, id, field.id, name, bytes.byteLength, type, Date.now())
    .run();
  await c.env.FILES.put(`answers/${fileId}`, bytes, {
    httpMetadata: { contentType: type },
  });
  return c.json(
    {
      kind: "file",
      id: fileId,
      name,
      size: bytes.byteLength,
      type,
    } satisfies FileAnswer,
    201,
  );
});

async function findSubmitted(c: AppContext, formId: string, submitKey: string) {
  const row = await c.env.DB.prepare(
    `SELECT id, submitted_at, duration_sec, answers FROM responses
     WHERE form_id = ? AND submit_key = ?`,
  )
    .bind(formId, submitKey)
    .first<{
      id: string;
      submitted_at: number;
      duration_sec: number | null;
      answers: string;
    }>();
  return row
    ? ({
        id: row.id,
        formId,
        submittedAt: row.submitted_at,
        answers: JSON.parse(row.answers),
        durationSec: row.duration_sec ?? undefined,
      } satisfies FormResponse)
    : null;
}

publicForms.post("/public/forms/:id/responses", async (c) => {
  const id = c.req.param("id");
  const body = await readObject(c, 1_000_000, "These answers are too long.");
  const form = await openForAnswers(c, id, Number(body.version) || undefined);
  if (!isObject(body.answers)) {
    throw new ServiceError("There were no answers to save.", "invalid");
  }
  const submitKey = text(body.submitKey, 80) || null;
  // A retry of something that did arrive: say yes, save nothing.
  const earlier = submitKey && (await findSubmitted(c, id, submitKey));
  if (earlier) return c.json(earlier);

  const { answers, files } = checkAnswers(form.pages, body.answers);
  for (const { fieldId, answer } of files) {
    const file = await c.env.DB.prepare(
      `SELECT name, size, type FROM response_files
       WHERE id = ? AND form_id = ? AND field_id = ? AND attached = 0`,
    )
      .bind(answer.id, id, fieldId)
      .first<{ name: string; size: number; type: string }>();
    if (!file) {
      throw new ServiceError("Choose your file again, then send.", "invalid");
    }
    answers[fieldId] = { kind: "file", id: answer.id, ...file };
  }

  const response: FormResponse = {
    id: newId("rsp"),
    formId: id,
    submittedAt: Date.now(),
    answers,
    ...(typeof body.durationSec === "number" && body.durationSec >= 0
      ? { durationSec: Math.min(Math.round(body.durationSec), 31_536_000) }
      : {}),
  };
  const { DB } = c.env;
  try {
    await DB.batch([
      DB.prepare(
        `INSERT INTO responses
           (id, form_id, version, submitted_at, duration_sec, answers, submit_key)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        response.id,
        id,
        form.version,
        response.submittedAt,
        response.durationSec ?? null,
        JSON.stringify(answers),
        submitKey,
      ),
      ...files.map(({ answer }) =>
        DB.prepare(
          "UPDATE response_files SET response_id = ?, attached = 1 WHERE id = ? AND attached = 0",
        ).bind(response.id, answer.id),
      ),
      DB.prepare(
        `INSERT INTO webhook_deliveries
           (id, webhook_id, response_id, next_attempt_at, created_at)
         SELECT 'dlv_' || lower(hex(randomblob(12))), id, ?1, ?2, ?2
         FROM webhooks WHERE form_id = ?3`,
      ).bind(response.id, response.submittedAt, id),
    ]);
  } catch (error) {
    // The same submission arrived twice at once and the other one won.
    const winner = submitKey && (await findSubmitted(c, id, submitKey));
    if (winner) return c.json(winner);
    throw error;
  }
  c.executionCtx.waitUntil(deliver(c.env, { responseId: response.id }));
  return c.json(response, 201);
});
