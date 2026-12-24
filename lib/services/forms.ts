import { isLayoutFieldType } from "@/lib/form/element-groups";
import { createField, createPage } from "@/lib/form/factories";
import { SAMPLE_FORM_PAGES } from "@/lib/form/sample-form";
import { type FormPage, validateAndNormalizeForm } from "@/lib/types";
import { localAuthService } from "./auth";
import { readForms, writeForms } from "./form-store";
import { readPreferences } from "./preferences";
import { readResponses, readStarts, removeResponsesFor } from "./responses";
import {
  DEFAULT_SETTINGS,
  readSettings,
  removeSettingsFor,
  writeSettings,
} from "./settings";
import { delay, makeId, readJson, writeJson } from "./storage";
import {
  type FormRecord,
  type FormSummary,
  type FormUpdate,
  type PublicForm,
  ServiceError,
  type WorkspaceStats,
} from "./types";

export type FormTemplate = "blank" | "sample";

export interface FormsService {
  list(): Promise<FormSummary[]>;
  stats(): Promise<WorkspaceStats>;
  /** Remembers that the form was just opened, for the Recents page. */
  markOpened(id: string): Promise<void>;
  get(id: string): Promise<FormRecord>;
  create(input?: {
    title?: string;
    template?: FormTemplate;
    /** Start from these pages instead of a template (e.g. an import). */
    pages?: FormPage[];
  }): Promise<FormRecord>;
  update(id: string, patch: FormUpdate): Promise<FormRecord>;
  remove(id: string): Promise<void>;
  duplicate(id: string): Promise<FormRecord>;
  publish(id: string): Promise<FormRecord>;
  unpublish(id: string): Promise<FormRecord>;
  /** Respondent view. `preview` returns the draft to its owner. */
  getPublic(id: string, options?: { preview?: boolean }): Promise<PublicForm>;
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

async function requireUserId() {
  const user = await localAuthService.getCurrentUser();
  if (!user) throw new ServiceError("Please log in again.", "unauthenticated");
  return user.id;
}

async function requireOwnedForm(id: string) {
  const userId = await requireUserId();
  const forms = readForms();
  const form = forms[id];
  if (!form || form.ownerId !== userId) {
    throw new ServiceError(
      "This form doesn't exist or was deleted.",
      "not_found",
    );
  }
  return { forms, form };
}

const countFields = (pages: FormPage[]) =>
  pages.reduce(
    (total, page) =>
      total + page.elements.filter((el) => !isLayoutFieldType(el.type)).length,
    0,
  );

const samePages = (a: FormPage[] | null, b: FormPage[]) =>
  !!a && JSON.stringify(a) === JSON.stringify(b);

const OPENED_KEY = "forms:opened";
const WEEK_MS = 7 * 86_400_000;

const readOpened = () => readJson<Record<string, number>>(OPENED_KEY, {});

export function toSummary(form: FormRecord): FormSummary {
  return {
    id: form.id,
    title: form.title,
    status: form.status,
    createdAt: form.createdAt,
    updatedAt: form.updatedAt,
    publishedAt: form.publishedAt,
    pageCount: form.pages.length,
    fieldCount: countFields(form.pages),
    responseCount: readResponses(form.id).length,
    hasUnpublishedChanges:
      form.status === "published" &&
      !samePages(form.publishedPages, form.pages),
    openedAt: readOpened()[form.id] ?? null,
  };
}

function blankPages(title: string): FormPage[] {
  const page = createPage(1);
  const intro = createField("headingDescriptionGroup", 1);
  const question = createField("text", 2);
  return [
    {
      ...page,
      elements: [
        intro.type === "headingDescriptionGroup"
          ? {
              ...intro,
              heading: title,
              text: "Tell respondents what this form is for.",
            }
          : intro,
        question,
      ],
    },
  ];
}

/** Local implementation backed by localStorage. */
export const localFormsService: FormsService = {
  async list() {
    await delay();
    const userId = await requireUserId();
    return Object.values(readForms())
      .filter((form) => form.ownerId === userId)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map(toSummary);
  },

  async stats() {
    await delay();
    const userId = await requireUserId();
    const mine = Object.values(readForms()).filter(
      (form) => form.ownerId === userId,
    );
    const since = Date.now() - WEEK_MS;
    let responsesThisWeek = 0;
    let finished = 0;
    let started = 0;
    for (const form of mine) {
      const responses = readResponses(form.id);
      finished += responses.length;
      started += readStarts(form.id);
      responsesThisWeek += responses.filter(
        (response) => response.submittedAt >= since,
      ).length;
    }
    return {
      liveForms: mine.filter((form) => form.status === "published").length,
      responsesThisWeek,
      completionRate: started ? finished / started : null,
    };
  },

  async markOpened(id) {
    await requireOwnedForm(id);
    writeJson(OPENED_KEY, { ...readOpened(), [id]: Date.now() });
  },

  async get(id) {
    await delay();
    const { form } = await requireOwnedForm(id);
    return clone(form);
  },

  async create(input = {}) {
    await delay();
    const ownerId = await requireUserId();
    const title = input.title?.trim() || "Untitled form";
    const pages = input.pages?.length
      ? clone(input.pages)
      : input.template === "sample"
        ? clone(SAMPLE_FORM_PAGES)
        : blankPages(title);
    const now = Date.now();
    const form: FormRecord = {
      id: makeId("frm"),
      ownerId,
      title,
      status: "draft",
      pages: validateAndNormalizeForm(pages).value,
      publishedPages: null,
      comments: {},
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
    };
    const forms = readForms();
    forms[form.id] = form;
    writeForms(forms);
    const { defaultFormStyle } = readPreferences(ownerId);
    if (defaultFormStyle !== DEFAULT_SETTINGS.formStyle) {
      writeSettings(form.id, { formStyle: defaultFormStyle });
    }
    return clone(form);
  },

  async update(id, patch) {
    const { forms, form } = await requireOwnedForm(id);
    if (patch.pages) {
      const result = validateAndNormalizeForm(patch.pages);
      if (!result.ok) {
        throw new ServiceError(
          result.errors[0]?.message ?? "The form has validation errors.",
          "invalid",
        );
      }
    }
    const next: FormRecord = {
      ...form,
      ...(patch.title !== undefined
        ? { title: patch.title.trim() || "Untitled form" }
        : {}),
      ...(patch.pages ? { pages: patch.pages } : {}),
      ...(patch.comments ? { comments: patch.comments } : {}),
      updatedAt: Date.now(),
    };
    forms[id] = next;
    writeForms(forms);
    return clone(next);
  },

  async remove(id) {
    await delay();
    const { forms } = await requireOwnedForm(id);
    delete forms[id];
    writeForms(forms);
    removeResponsesFor(id);
    removeSettingsFor(id);
  },

  async duplicate(id) {
    await delay();
    const { forms, form } = await requireOwnedForm(id);
    const now = Date.now();
    const copy: FormRecord = {
      ...clone(form),
      id: makeId("frm"),
      title: `${form.title} (copy)`,
      status: "draft",
      publishedPages: null,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    forms[copy.id] = copy;
    writeForms(forms);
    return clone(copy);
  },

  async publish(id) {
    await delay();
    const { forms, form } = await requireOwnedForm(id);
    const now = Date.now();
    const next: FormRecord = {
      ...form,
      status: "published",
      publishedPages: clone(form.pages),
      publishedAt: now,
      updatedAt: now,
    };
    forms[id] = next;
    writeForms(forms);
    return clone(next);
  },

  async unpublish(id) {
    await delay();
    const { forms, form } = await requireOwnedForm(id);
    const next: FormRecord = {
      ...form,
      status: "draft",
      updatedAt: Date.now(),
    };
    forms[id] = next;
    writeForms(forms);
    return clone(next);
  },

  async getPublic(id, options = {}) {
    await delay(200);
    const form = readForms()[id];
    if (!form) {
      throw new ServiceError("This form doesn't exist.", "not_found");
    }
    const settings = readSettings(id);
    let pages = form.status === "published" ? form.publishedPages : null;
    let isPreview = false;
    if (options.preview) {
      const user = await localAuthService.getCurrentUser();
      if (user?.id === form.ownerId) {
        pages = form.pages;
        isPreview = true;
      }
    }
    if (!pages) {
      throw new ServiceError("This form isn't published yet.", "unavailable");
    }
    return {
      id: form.id,
      title: form.title,
      pages: clone(pages),
      acceptingResponses: settings.acceptingResponses,
      thankYouMessage: settings.thankYouMessage,
      successRedirectUrl: settings.successRedirectUrl,
      formStyle: settings.formStyle,
      isPreview,
    };
  },
};
