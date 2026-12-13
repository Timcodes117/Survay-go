import {
  type FormStep,
  isAnswerable,
  toAnswerValue,
} from "@/lib/form/respondent";
import { type AnswerValue, api, type PublicForm } from "@/lib/services";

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
      if (isAnswerable(field)) {
        answers[field.id] = toAnswerValue(field, values[field.id]);
      }
    }
  }
  await api.responses.submit(form.id, answers, {
    durationSec: Math.round((Date.now() - startedAt) / 1000),
  });
}

/** Seconds left before a redirect, or null when there is none. */
export const REDIRECT_SECONDS = 5;
