import { isLayoutFieldType } from "@/lib/form/element-groups";
import type { AnswerValue, FormResponse } from "@/lib/services/types";
import type { FormField, FormPage } from "@/lib/types";

const DAY_MS = 86_400_000;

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

/** Plausible fake answers, spread over the last 30 days, denser recently. */
export function sampleResponses(
  fields: FormField[],
  count: number,
): Array<Pick<FormResponse, "submittedAt" | "answers" | "durationSec">> {
  const now = Date.now();
  return Array.from({ length: count }, (_, i) => ({
    submittedAt: Math.round(now - Math.random() ** 2 * 30 * DAY_MS),
    answers: Object.fromEntries(
      fields.map((field) => [field.id, sampleAnswer(field, i + 1)]),
    ),
    durationSec: 30 + Math.round(Math.random() * 240),
  }));
}
