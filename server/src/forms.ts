import { countFields } from "@/lib/form/new-form";
import { DEFAULT_SETTINGS } from "@/lib/form/settings-rules";
import type {
  FormRecord,
  FormSettings,
  FormVisibility,
} from "@/lib/services/types";
import { ServiceError } from "@/lib/services/types";
import { type FormPage, validateAndNormalizeForm } from "@/lib/types";
import type { Env } from "./env";
import { byteLength, HttpError } from "./http";

/** D1 rows stop at 2 MB, and pages and comments share one. */
export const MAX_PAGES_BYTES = 1_000_000;
export const MAX_COMMENTS_BYTES = 500_000;

export const FORM_TOO_LARGE =
  "This form is too large to save. Use smaller images or split it into two forms.";

interface FormRow {
  id: string;
  owner_id: string;
  title: string;
  status: FormRecord["status"];
  pages: string;
  comments: string;
  published_pages: string | null;
  created_at: number;
  updated_at: number;
  published_at: number | null;
}

export const formNotFound = () =>
  new ServiceError("This form doesn't exist or was deleted.", "not_found");

export async function readForm(
  env: Env,
  ownerId: string,
  id: string,
): Promise<FormRecord> {
  const row = await env.DB.prepare(
    `SELECT forms.*, form_versions.pages AS published_pages
     FROM forms LEFT JOIN form_versions
       ON form_versions.form_id = forms.id
       AND form_versions.version = forms.published_version
     WHERE forms.id = ? AND forms.owner_id = ?`,
  )
    .bind(id, ownerId)
    .first<FormRow>();
  if (!row) throw formNotFound();
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    status: row.status,
    pages: JSON.parse(row.pages),
    publishedPages: row.published_pages
      ? JSON.parse(row.published_pages)
      : null,
    comments: JSON.parse(row.comments),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

/** Throws unless `ownerId` owns the form. */
export async function requireForm(env: Env, ownerId: string, id: string) {
  const row = await env.DB.prepare(
    "SELECT id FROM forms WHERE id = ? AND owner_id = ?",
  )
    .bind(id, ownerId)
    .first();
  if (!row) throw formNotFound();
}

/** Checks pages from the outside and returns what gets stored. */
export function preparePages(input: unknown) {
  const result = validateAndNormalizeForm(input);
  if (!result.ok) {
    throw new ServiceError(
      result.errors[0]?.message ?? "The form has validation errors.",
      "invalid",
    );
  }
  const json = JSON.stringify(result.value);
  if (byteLength(json) > MAX_PAGES_BYTES) {
    throw new HttpError(FORM_TOO_LARGE, "invalid", 413);
  }
  return {
    json,
    pageCount: result.value.length,
    fieldCount: countFields(result.value),
  };
}

/** Stored access rules, and the names the app uses for them today. */
export type Access = "owner" | "link" | "list" | "password";

const VISIBILITY: Record<Access, FormVisibility> = {
  owner: "only-me",
  link: "everyone",
  list: "contacts",
  password: "contacts",
};
const ACCESS: Record<FormVisibility, Access> = {
  "only-me": "owner",
  everyone: "link",
  contacts: "list",
};

export const isVisibility = (value: unknown): value is FormVisibility =>
  typeof value === "string" && Object.hasOwn(ACCESS, value);

/** The settings kept as JSON: all of them except the ones with a column. */
const optionsOf = (settings: FormSettings) => {
  const {
    visibility: _visibility,
    acceptingResponses: _accepting,
    responseRetentionDays: _days,
    webhookUrl: _url,
    webhookSecret: _secret,
    webhookHeaders: _headers,
    ...options
  } = settings;
  return options;
};

interface SettingsRow {
  access: Access;
  accepting_responses: number;
  retention_days: number;
  options: string;
  webhook_id: string | null;
  url: string | null;
  secret: string | null;
  headers: string | null;
}

export async function readSettings(
  env: Env,
  formId: string,
): Promise<{ settings: FormSettings; webhookId: string | null }> {
  const row = await env.DB.prepare(
    `SELECT form_settings.*, webhooks.id AS webhook_id, url, secret, headers
     FROM form_settings LEFT JOIN webhooks
       ON webhooks.form_id = form_settings.form_id
     WHERE form_settings.form_id = ?
     ORDER BY webhooks.created_at LIMIT 1`,
  )
    .bind(formId)
    .first<SettingsRow>();
  if (!row) throw formNotFound();
  return {
    webhookId: row.webhook_id,
    settings: {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(row.options),
      visibility: VISIBILITY[row.access],
      acceptingResponses: row.accepting_responses === 1,
      responseRetentionDays: row.retention_days,
      webhookUrl: row.url ?? "",
      webhookSecret: row.secret ?? "",
      webhookHeaders: row.headers ?? DEFAULT_SETTINGS.webhookHeaders,
    },
  };
}

export const saveSettingsStatement = (
  env: Env,
  formId: string,
  settings: FormSettings,
) =>
  env.DB.prepare(
    `UPDATE form_settings SET access = ?, accepting_responses = ?,
       retention_days = ?, options = ? WHERE form_id = ?`,
  ).bind(
    ACCESS[settings.visibility],
    Number(settings.acceptingResponses),
    settings.responseRetentionDays,
    JSON.stringify(optionsOf(settings)),
    formId,
  );

export interface OpenForm {
  id: string;
  ownerId: string;
  title: string;
  version: number;
  pages: FormPage[];
  accepting: boolean;
  settings: Partial<FormSettings>;
}

/**
 * The one gate to a published form. Opening, uploading and answering all go
 * through here, so nobody can answer a form they aren't allowed to open.
 * Locked forms (listed emails, shared password) plug in here.
 */
export async function openForm(
  env: Env,
  id: string,
  callerId: string | null,
  wantedVersion?: number,
): Promise<OpenForm> {
  const row = await env.DB.prepare(
    `SELECT forms.owner_id, forms.title, forms.status, form_settings.access,
       form_settings.accepting_responses, form_settings.options,
       COALESCE(seen.version, latest.version) AS version,
       COALESCE(seen.pages, latest.pages) AS pages
     FROM forms
     JOIN form_settings ON form_settings.form_id = forms.id
     LEFT JOIN form_versions latest
       ON latest.form_id = forms.id AND latest.version = forms.published_version
     LEFT JOIN form_versions seen
       ON seen.form_id = forms.id AND seen.version = ?
     WHERE forms.id = ?`,
  )
    .bind(wantedVersion ?? null, id)
    .first<{
      owner_id: string;
      title: string;
      status: string;
      access: Access;
      accepting_responses: number;
      options: string;
      version: number | null;
      pages: string | null;
    }>();
  if (!row) throw new ServiceError("This form doesn't exist.", "not_found");
  if (row.status !== "published" || !row.pages || !row.version) {
    throw new ServiceError("This form isn't published yet.", "unavailable");
  }
  if (row.access !== "link" && row.owner_id !== callerId) {
    throw new ServiceError(
      row.access === "owner"
        ? "Only its owner can open this form."
        : "This form is only open to people its owner invited.",
      "forbidden",
    );
  }
  return {
    id,
    ownerId: row.owner_id,
    title: row.title,
    version: row.version,
    pages: JSON.parse(row.pages),
    accepting: row.accepting_responses === 1,
    settings: JSON.parse(row.options),
  };
}
