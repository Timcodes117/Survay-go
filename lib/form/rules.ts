import type { FormField, FormPage, ShowCondition } from "@/lib/types";
import { isLayoutFieldType } from "./element-groups";

const texts = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.map(String)
    : value === undefined || value === null || value === ""
      ? []
      : [String(value)];

export function conditionHolds(rule: ShowCondition, value: unknown) {
  const given = texts(value).map((text) => text.trim().toLowerCase());
  if (rule.op === "answered") return given.length > 0;
  const same = given.includes((rule.value ?? "").trim().toLowerCase());
  return rule.op === "is" ? same : !same;
}

/**
 * Ids of the fields to show for these answers. A rule about a question that
 * is itself hidden sees it as unanswered.
 */
export function visibleFieldIds(
  pages: Array<Pick<FormPage, "elements">>,
  values: Record<string, unknown>,
): Set<string> {
  const shown = new Set<string>();
  for (const { elements } of pages) {
    for (const field of elements) {
      if (field.visible === false) continue;
      const ok = (field.showIf ?? []).every((rule) =>
        conditionHolds(
          rule,
          shown.has(rule.fieldId) ? values[rule.fieldId] : undefined,
        ),
      );
      if (ok) shown.add(field.id);
    }
  }
  return shown;
}

/** Answers a rule can compare with, when the question has a fixed list. */
export function ruleValues(field: FormField): string[] | null {
  if ("options" in field) return field.options.filter((o) => o.trim());
  if (field.type === "rating") {
    return Array.from({ length: field.max ?? 5 }, (_, i) => String(i + 1));
  }
  if (field.type === "scale") {
    const min = field.min ?? 0;
    return Array.from({ length: (field.max ?? 10) - min + 1 }, (_, i) =>
      String(min + i),
    );
  }
  return null;
}

/** Questions a rule can look at: every one that collects an answer. */
export const ruleSources = (pages: FormPage[], exceptId: string) =>
  pages
    .flatMap((page) => page.elements)
    .filter(
      (field) => field.id !== exceptId && !isLayoutFieldType(field.type),
    );
