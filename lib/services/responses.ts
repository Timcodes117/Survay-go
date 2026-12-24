import { isLayoutFieldType } from "@/lib/form/element-groups";
import type { FormField, FormPage } from "@/lib/types";
import { localAuthService } from "./auth";
import { readForms } from "./form-store";
import { readSettings } from "./settings";
import { delay, makeId, readJson, removeKey, writeJson } from "./storage";
import { type AnswerValue, type FormResponse, ServiceError } from "./types";

export interface ResponsesService {
  list(formId: string): Promise<FormResponse[]>;
  submit(
    formId: string,
    answers: Record<string, AnswerValue>,
    meta?: { durationSec?: number },
  ): Promise<FormResponse>;
  /** Counts someone beginning the form, for completion rates. */
  recordStart(formId: string): Promise<void>;
  /** How many people began the form. */
  countStarts(formId: string): Promise<number>;
  remove(formId: string, responseId: string): Promise<void>;
  clear(formId: string): Promise<void>;
  /** Dev helper: fill a form with plausible fake responses. */
  seedSample(formId: string, count?: number): Promise<FormResponse[]>;
}

const key = (formId: string) => `responses:${formId}`;
const DAY_MS = 86_400_000;

export const readResponses = (formId: string) =>
  readJson<FormResponse[]>(key(formId), []);

const startsKey = (formId: string) => `starts:${formId}`;

/** Never lower than the answers we have, so rates stay at or under 100%. */
export const readStarts = (formId: string) =>
  Math.max(
    readJson<number>(startsKey(formId), 0),
    readResponses(formId).length,
  );

export const removeResponsesFor = (formId: string) => {
  removeKey(key(formId));
  removeKey(startsKey(formId));
};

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

const pick = <T>(items: readonly T[]) =>
  items[Math.floor(Math.random() * items.length)];

const FIRST = ["Ada", "Kemi", "Liam", "Sofia", "Tunde", "Mei", "Noah", "Zara"];
const LAST = ["Okafor", "Smith", "Chen", "Garcia", "Mensah", "Patel", "Kim"];
const WORDS =
  "great fast simple helpful clear confusing slow detailed friendly useful".split(
    " ",
  );

function sampleAnswer(field: FormField, i: number): AnswerValue {
  const name = `${pick(FIRST)} ${pick(LAST)}`;
  switch (field.type) {
    case "text":
      return name;
    case "textarea":
      return `It was ${pick(WORDS)} and ${pick(WORDS)}.`;
    case "email":
      return `${name.toLowerCase().replace(" ", ".")}${i}@example.com`;
    case "phone":
      return `+1 555 01${String(i).padStart(2, "0")}`;
    case "number": {
      const min = field.min ?? 1;
      const max = field.max ?? Math.max(min + 10, 10);
      return Math.round(min + Math.random() * (max - min));
    }
    case "radio":
    case "select":
      return field.options.length ? pick(field.options) : null;
    case "checkbox":
      return field.options.filter(() => Math.random() > 0.5);
    case "date":
      return new Date(Date.now() - Math.random() * 60 * DAY_MS)
        .toISOString()
        .slice(0, 10);
    case "time":
      return `${String(8 + (i % 10)).padStart(2, "0")}:30`;
    case "url":
      return `https://example.com/${i}`;
    case "address":
      return `${10 + i} Market Street, Springfield`;
    case "file":
    case "image":
    case "signature":
      return {
        kind: "file",
        name: `upload-${i}.png`,
        size: 48_000,
        type: "image/png",
      };
    default:
      return null;
  }
}

export function answerableFields(pages: FormPage[]) {
  return pages.flatMap((page) =>
    page.elements.filter((el) => !isLayoutFieldType(el.type)),
  );
}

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

  async recordStart(formId) {
    writeJson(startsKey(formId), readStarts(formId) + 1);
  },

  async countStarts(formId) {
    await requireOwner(formId);
    return readStarts(formId);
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
    const now = Date.now();
    const seeded: FormResponse[] = Array.from({ length: count }, (_, i) => ({
      id: makeId("rsp"),
      formId,
      // Spread across the last 30 days, denser recently.
      submittedAt: Math.round(now - Math.random() ** 2 * 30 * DAY_MS),
      answers: Object.fromEntries(
        fields.map((field) => [field.id, sampleAnswer(field, i + 1)]),
      ),
      durationSec: 30 + Math.round(Math.random() * 240),
    }));
    writeJson(startsKey(formId), readStarts(formId) + Math.round(count * 1.2));
    writeJson(key(formId), [...readResponses(formId), ...seeded]);
    return seeded;
  },
};
