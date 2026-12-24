import type { GoogleForm } from "@/lib/form/google-forms";
import { localAuthService } from "./auth";
import { SAMPLE_GOOGLE_FORMS } from "./google-forms-samples";
import { delay, readJson, removeKey, writeJson } from "./storage";
import { ServiceError } from "./types";

/**
 * Importing forms from other tools. Only Google Forms for now.
 *
 * Backend plan (Cloudflare Worker):
 * - `POST /integrations/google/connect` starts Google OAuth (authorization
 *   code + PKCE) with scope `https://www.googleapis.com/auth/drive.file`.
 *   That scope only grants files the user picks in the Google Picker, which
 *   keeps the app out of restricted-scope review. Store the refresh token per
 *   user in D1, encrypted with a Worker secret.
 * - `GET /integrations/google` returns `GoogleConnection | null`;
 *   `DELETE /integrations/google` revokes the token and deletes it.
 * - `GET /integrations/google/forms` lists forms the user opened through the
 *   Picker (Drive `files.list`, mimeType `application/vnd.google-apps.form`).
 * - `GET /integrations/google/forms/:id` proxies Forms API `forms.get` and
 *   returns its JSON untouched. Mapping runs in the browser
 *   (`lib/form/google-forms.ts`), so the Worker needs no Forms logic.
 * Map Google errors: 403 -> `forbidden`, 404 -> `not_found`, revoked or
 * expired grant -> `unauthenticated` (the UI asks to reconnect).
 */

export interface GoogleConnection {
  email: string;
  name: string;
  connectedAt: number;
  /** Google stopped accepting the grant; the person has to sign in again. */
  expired?: boolean;
}

export interface GoogleFormListItem {
  formId: string;
  title: string;
  updatedAt: number;
  questionCount: number;
}

export interface ImportService {
  /** True while sample data stands in for the real Google account. */
  readonly isDemo: boolean;
  getGoogleConnection(): Promise<GoogleConnection | null>;
  /** Opens Google's consent screen in the real implementation. */
  connectGoogle(): Promise<GoogleConnection>;
  disconnectGoogle(): Promise<void>;
  listGoogleForms(): Promise<GoogleFormListItem[]>;
  /** Raw Forms API JSON. Map it with `mapGoogleForm`. */
  getGoogleForm(formId: string): Promise<GoogleForm>;
}

const connectionKey = (userId: string) => `google-connection:${userId}`;

async function requireUser() {
  const user = await localAuthService.getCurrentUser();
  if (!user) throw new ServiceError("Please log in again.", "unauthenticated");
  return user;
}

async function requireConnection() {
  const user = await requireUser();
  const connection = readJson<GoogleConnection | null>(
    connectionKey(user.id),
    null,
  );
  if (!connection) {
    throw new ServiceError(
      "Connect your Google account first.",
      "unauthenticated",
    );
  }
  return connection;
}

const countQuestions = (form: GoogleForm) =>
  (form.items ?? []).reduce(
    (sum, item) =>
      sum +
      (item.questionItem ? 1 : 0) +
      (item.questionGroupItem?.questions?.length ?? 0),
    0,
  );

/**
 * Local mock. Any valid form id works: known sample ids return that sample,
 * others return the first sample under the pasted id. Ids containing
 * "private" or "missing" return the access and not-found errors so those
 * screens can be tried.
 */
export const localImportService: ImportService = {
  isDemo: true,

  async getGoogleConnection() {
    const user = await localAuthService.getCurrentUser();
    if (!user) return null;
    return readJson<GoogleConnection | null>(connectionKey(user.id), null);
  },

  async connectGoogle() {
    const user = await requireUser();
    await delay(900);
    const connection: GoogleConnection = {
      email: user.email,
      name: user.name,
      connectedAt: Date.now(),
    };
    writeJson(connectionKey(user.id), connection);
    return connection;
  },

  async disconnectGoogle() {
    const user = await requireUser();
    await delay();
    removeKey(connectionKey(user.id));
  },

  async listGoogleForms() {
    await requireConnection();
    await delay(500);
    const now = Date.now();
    return SAMPLE_GOOGLE_FORMS.map(({ form, updatedAgo }) => ({
      formId: form.formId,
      title: form.info?.title ?? "Untitled form",
      updatedAt: now - updatedAgo,
      questionCount: countQuestions(form),
    }));
  },

  async getGoogleForm(formId) {
    await requireConnection();
    await delay(700);
    if (/private/i.test(formId)) {
      throw new ServiceError(
        "Your Google account can't open this form. Ask its owner to add you as an editor, then try again.",
        "forbidden",
      );
    }
    if (/missing/i.test(formId)) {
      throw new ServiceError(
        "We couldn't find that form. It may have been deleted, or the link is incomplete.",
        "not_found",
      );
    }
    const sample = SAMPLE_GOOGLE_FORMS.find(
      ({ form }) => form.formId === formId,
    )?.form ?? { ...SAMPLE_GOOGLE_FORMS[0].form, formId };
    return JSON.parse(JSON.stringify(sample)) as GoogleForm;
  },
};
