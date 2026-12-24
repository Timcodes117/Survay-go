import {
  type FormStep,
  isAnswerable,
  toAnswerValue,
} from "@/lib/form/respondent";
import {
  type AnswerValue,
  api,
  type FileAnswer,
  type PublicForm,
} from "@/lib/services";
import { makeId } from "@/lib/services/storage";

/** Files already sent, so trying again after a failure doesn't resend them. */
const uploads = new WeakMap<File, Map<string, FileAnswer>>();

async function uploadOnce(form: PublicForm, fieldId: string, file: File) {
  const done = uploads.get(file) ?? new Map<string, FileAnswer>();
  uploads.set(file, done);
  const key = `${form.id}:${fieldId}`;
  const existing = done.get(key);
  if (existing) return existing;
  const answer = await api.responses.uploadFile(
    form.id,
    fieldId,
    file,
    form.version,
  );
  done.set(key, answer);
  return answer;
}

/** One key per filled-in copy of the form, kept across retries. */
const submitKeys = new Map<string, string>();

function submitKeyFor(formId: string, startedAt: number) {
  const fill = `${formId}:${startedAt}`;
  const key = submitKeys.get(fill) ?? makeId("sub");
  submitKeys.set(fill, key);
  return key;
}

/** Saves one response. Previews are never saved. */
export async function submitAnswers(
  form: PublicForm,
  steps: FormStep[],
  values: Record<string, unknown>,
  startedAt: number,
) {
  if (form.isPreview) return;
  const answers: Record<string, AnswerValue> = {};
  for (const step of steps) {
    for (const field of step.elements) {
      if (!isAnswerable(field)) continue;
      const value = values[field.id];
      answers[field.id] =
        value instanceof File
          ? await uploadOnce(form, field.id, value)
          : toAnswerValue(field, value);
    }
  }
  await api.responses.submit(form.id, answers, {
    durationSec: Math.round((Date.now() - startedAt) / 1000),
    version: form.version,
    submitKey: submitKeyFor(form.id, startedAt),
  });
}

/** Seconds left before a redirect, or null when there is none. */
export const REDIRECT_SECONDS = 5;
