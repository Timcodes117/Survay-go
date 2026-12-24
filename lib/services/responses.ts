import { answerableFields, sampleResponses } from "@/lib/form/sample-responses";
import { localAuthService } from "./auth";
import { readForms } from "./form-store";
import { readSettings } from "./settings";
import { delay, makeId, readJson, removeKey, writeJson } from "./storage";
import {
  type AnswerValue,
  type FileAnswer,
  type FormResponse,
  ServiceError,
} from "./types";

export interface SubmitMeta {
  durationSec?: number;
  /** The published version the respondent saw (`PublicForm.version`). */
  version?: number;
  /** Same key on a retry, so one submission is never saved twice. */
  submitKey?: string;
}

export interface ResponsesService {
  list(formId: string): Promise<FormResponse[]>;
  submit(
    formId: string,
    answers: Record<string, AnswerValue>,
    meta?: SubmitMeta,
  ): Promise<FormResponse>;
  /** Sends one picked file ahead of the answers it belongs to. */
  uploadFile(
    formId: string,
    fieldId: string,
    file: File,
    version?: number,
  ): Promise<FileAnswer>;
  /** The file behind an answer, or null when it was never uploaded. */
  downloadFile(formId: string, answer: FileAnswer): Promise<Blob | null>;
  remove(formId: string, responseId: string): Promise<void>;
  clear(formId: string): Promise<void>;
  /** Dev helper: fill a form with plausible fake responses. */
  seedSample(formId: string, count?: number): Promise<FormResponse[]>;
}

const key = (formId: string) => `responses:${formId}`;
const DAY_MS = 86_400_000;

export const readResponses = (formId: string) =>
  readJson<FormResponse[]>(key(formId), []);

export const removeResponsesFor = (formId: string) => removeKey(key(formId));

async function requireOwner(formId: string) {
  const user = await localAuthService.getCurrentUser();
  const form = readForms()[formId];
  if (!user) throw new ServiceError("Please log in again.", "unauthenticated");
  if (!form || form.ownerId !== user.id) {
    throw new ServiceError(
      "This form doesn't exist or was deleted.",
      "not_found",
    );
  }
  return form;
}

/** Drops responses older than the form's retention window. */
function applyRetention(formId: string, responses: FormResponse[]) {
  const { responseRetentionDays } = readSettings(formId);
  const cutoff = Date.now() - responseRetentionDays * DAY_MS;
  const kept = responses.filter((r) => r.submittedAt >= cutoff);
  if (kept.length !== responses.length) writeJson(key(formId), kept);
  return kept;
}

export { answerableFields };

export const localResponsesService: ResponsesService = {
  async list(formId) {
    await delay();
    await requireOwner(formId);
    return applyRetention(formId, readResponses(formId)).sort(
      (a, b) => b.submittedAt - a.submittedAt,
    );
  },

  async submit(formId, answers, meta = {}) {
    await delay(400);
    const form = readForms()[formId];
    if (!form || form.status !== "published") {
      throw new ServiceError(
        "This form isn't accepting responses.",
        "unavailable",
      );
    }
    if (!readSettings(formId).acceptingResponses) {
      throw new ServiceError(
        "This form is closed to new responses.",
        "unavailable",
      );
    }
    const response: FormResponse = {
      id: makeId("rsp"),
      formId,
      submittedAt: Date.now(),
      answers,
      durationSec: meta.durationSec,
    };
    writeJson(key(formId), [...readResponses(formId), response]);
    return response;
  },

  async uploadFile(_formId, _fieldId, file) {
    // The browser can't host files, so only the details are kept.
    return { kind: "file", name: file.name, size: file.size, type: file.type };
  },

  async downloadFile() {
    return null;
  },

  async remove(formId, responseId) {
    await requireOwner(formId);
    writeJson(
      key(formId),
      readResponses(formId).filter((r) => r.id !== responseId),
    );
  },

  async clear(formId) {
    await requireOwner(formId);
    removeResponsesFor(formId);
  },

  async seedSample(formId, count = 40) {
    await delay(250);
    const form = await requireOwner(formId);
    const fields = answerableFields(form.publishedPages ?? form.pages);
    const seeded: FormResponse[] = sampleResponses(fields, count).map(
      (sample) => ({ id: makeId("rsp"), formId, ...sample }),
    );
    writeJson(key(formId), [...readResponses(formId), ...seeded]);
    return seeded;
  },
};
