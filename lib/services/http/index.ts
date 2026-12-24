import type { AssetsService } from "../assets";
import type { FormsService } from "../forms";
import type { PeopleService } from "../people";
import type { ResponsesService } from "../responses";
import type { SettingsService } from "../settings";
import type { FormResponse } from "../types";
import { call, callForBlob, callPublic, enc } from "./client";

export { httpAuthService } from "./auth";
export { API_URL } from "./client";

export const httpFormsService: FormsService = {
  list: () => call("/forms"),
  get: (id) => call(`/forms/${enc(id)}`),
  create: (input = {}) => call("/forms", { method: "POST", body: input }),
  update: (id, patch) =>
    call(`/forms/${enc(id)}`, { method: "PATCH", body: patch }),
  remove: (id) => call(`/forms/${enc(id)}`, { method: "DELETE" }),
  duplicate: (id) => call(`/forms/${enc(id)}/duplicate`, { method: "POST" }),
  publish: (id) => call(`/forms/${enc(id)}/publish`, { method: "POST" }),
  unpublish: (id) => call(`/forms/${enc(id)}/unpublish`, { method: "POST" }),
  getPublic: (id, { preview } = {}) =>
    preview
      ? call(`/public/forms/${enc(id)}?preview=1`)
      : callPublic(`/public/forms/${enc(id)}`),
};

export const httpResponsesService: ResponsesService = {
  async list(formId) {
    const all: FormResponse[] = [];
    let cursor: string | null = "";
    while (cursor !== null) {
      const page: { responses: FormResponse[]; cursor: string | null } =
        await call(`/forms/${enc(formId)}/responses?cursor=${enc(cursor)}`);
      all.push(...page.responses);
      cursor = page.cursor;
    }
    return all;
  },
  submit: (formId, answers, meta = {}) =>
    callPublic(`/public/forms/${enc(formId)}/responses`, {
      method: "POST",
      body: { answers, ...meta },
    }),
  uploadFile: (formId, fieldId, file, version) =>
    callPublic(
      `/public/forms/${enc(formId)}/uploads?field=${enc(fieldId)}&name=${enc(file.name)}&version=${version ?? ""}`,
      { method: "POST", body: file },
    ),
  downloadFile: async (formId, answer) =>
    answer.id
      ? callForBlob(`/forms/${enc(formId)}/files/${enc(answer.id)}`)
      : null,
  remove: (formId, responseId) =>
    call(`/forms/${enc(formId)}/responses/${enc(responseId)}`, {
      method: "DELETE",
    }),
  clear: (formId) =>
    call(`/forms/${enc(formId)}/responses`, { method: "DELETE" }),
  seedSample: (formId, count) =>
    call(`/forms/${enc(formId)}/responses/sample`, {
      method: "POST",
      body: { count },
    }),
};

export const httpSettingsService: SettingsService = {
  get: (formId) => call(`/forms/${enc(formId)}/settings`),
  update: (formId, patch) =>
    call(`/forms/${enc(formId)}/settings`, { method: "PATCH", body: patch }),
  save: (formId, settings) =>
    call(`/forms/${enc(formId)}/settings`, { method: "PATCH", body: settings }),
  testWebhook: (settings) =>
    call("/webhooks/test", { method: "POST", body: settings }),
};

export const httpPeopleService: PeopleService = {
  list: () => call("/people"),
  invite: (input) => call("/people", { method: "POST", body: input }),
  importContacts: (rows) =>
    call("/people/import", { method: "POST", body: { rows } }),
  updateRole: (id, role) =>
    call(`/people/${enc(id)}`, { method: "PATCH", body: { role } }),
  resendInvite: (id) => call(`/people/${enc(id)}/invite`, { method: "POST" }),
  remove: (id) => call(`/people/${enc(id)}`, { method: "DELETE" }),
};

export const httpAssetsService: AssetsService = {
  list: () => call("/assets"),
  upload: (file) =>
    call(`/assets?name=${enc(file.name)}`, { method: "POST", body: file }),
  addFromUrl: (input) => call("/assets/link", { method: "POST", body: input }),
  rename: (id, name) =>
    call(`/assets/${enc(id)}`, { method: "PATCH", body: { name } }),
  remove: (id) => call(`/assets/${enc(id)}`, { method: "DELETE" }),
};
