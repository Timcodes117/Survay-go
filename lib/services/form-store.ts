import { readJson, writeJson } from "./storage";
import type { FormRecord } from "./types";

const FORMS_KEY = "forms";

export const readForms = () =>
  readJson<Record<string, FormRecord>>(FORMS_KEY, {});

export const writeForms = (forms: Record<string, FormRecord>) =>
  writeJson(FORMS_KEY, forms);
