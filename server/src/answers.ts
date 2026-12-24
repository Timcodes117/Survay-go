import {
  buildSteps,
  isAnswerable,
  validateAnswer,
} from "@/lib/form/respondent";
import {
  type AnswerValue,
  type FileAnswer,
  ServiceError,
} from "@/lib/services/types";
import type { FormField, FormPage } from "@/lib/types";
import { isObject } from "./http";

const MAX_TEXT = 20_000;

/** The questions a respondent can see, by id. */
export const questionsOf = (pages: FormPage[]) =>
  new Map(
    buildSteps(pages)
      .flatMap((step) => step.elements)
      .filter(isAnswerable)
      .map((field) => [field.id, field] as const),
  );

export const isFileField = (field: FormField) =>
  field.type === "file" || field.type === "image" || field.type === "signature";

/** Turns an untrusted value into the right shape for its question. */
function shape(field: FormField, value: unknown): AnswerValue | undefined {
  if (value === null || value === undefined || value === "") return null;
  if (isFileField(field)) {
    return isObject(value) &&
      value.kind === "file" &&
      typeof value.id === "string"
      ? { kind: "file", id: value.id, name: "", size: 0, type: "" }
      : undefined;
  }
  switch (field.type) {
    case "number":
      return typeof value === "number" ? value : undefined;
    case "checkbox": {
      if (!Array.isArray(value)) return undefined;
      const picked = [...new Set(value)];
      return picked.every((v) => field.options.includes(v))
        ? picked
        : undefined;
    }
    case "radio":
    case "select":
      return typeof value === "string" && field.options.includes(value)
        ? value
        : undefined;
    default:
      return typeof value === "string" && value.length <= MAX_TEXT
        ? value.trim()
        : undefined;
  }
}

/**
 * Checks a submission against the questions that were published. Answers to
 * anything else are dropped. File answers come back with only their id, for
 * the caller to look up.
 */
export function checkAnswers(
  pages: FormPage[],
  input: Record<string, unknown>,
) {
  const answers: Record<string, AnswerValue> = {};
  const files: Array<{ fieldId: string; answer: FileAnswer & { id: string } }> =
    [];
  for (const [id, field] of questionsOf(pages)) {
    const value = shape(field, Object.hasOwn(input, id) ? input[id] : null);
    const problem =
      value === undefined
        ? isFileField(field)
          ? "Choose the file again."
          : "Check this answer."
        : validateAnswer(field, value);
    if (value === undefined || problem) {
      throw new ServiceError(`${field.title}: ${problem}`, "invalid");
    }
    answers[id] = value;
    if (isObject(value)) {
      files.push({ fieldId: id, answer: value as FileAnswer & { id: string } });
    }
  }
  return { answers, files };
}
