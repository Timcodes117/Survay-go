import type { FormField, FormPage } from "@/lib/types";
import { isLayoutFieldType, typeLabel } from "./element-groups";

export interface FormProblem {
  /** Errors block publishing. Warnings don't. */
  severity: "error" | "warning";
  elementId: string | null;
  pageId: string | null;
  /** For the list: "Question 1 has no label". */
  title: string;
  /** Where it is: "Page 1 · Short answer". */
  where: string;
  /** Under the question itself. Says how to fix it. */
  fix: string;
}

export const pageName = (page: FormPage, index: number) =>
  page.alias.trim() || `Page ${index + 1}`;

export const fieldName = (field: FormField) =>
  field.title.trim() ||
  (isLayoutFieldType(field.type) ? typeLabel(field.type) : "Untitled question");

/** What the row in the pages list, search and comments call a field. */
export const fieldRowName = (field: FormField) => {
  if (field.type === "headingDescriptionGroup") return field.heading;
  if (field.type === "heading") return field.label ?? fieldName(field);
  return fieldName(field);
};

export function findProblems(pages: FormPage[]): FormProblem[] {
  const problems: FormProblem[] = [];
  const seen = new Set<string>();
  let questions = 0;

  pages.forEach((page, pageIndex) => {
    let number = 0;
    for (const field of page.elements) {
      const layout = isLayoutFieldType(field.type);
      if (!layout) {
        number += 1;
        questions += 1;
      }
      const at = {
        elementId: field.id,
        pageId: page.id,
        where: `Page ${pageIndex + 1} · ${typeLabel(field.type)}`,
      };
      const name = field.title.trim()
        ? `“${field.title.trim()}”`
        : `Question ${number}`;
      const add = (
        severity: FormProblem["severity"],
        title: string,
        fix: string,
      ) => problems.push({ severity, title, fix, ...at });

      if (!layout && !field.title.trim()) {
        add(
          "error",
          `Question ${number} has no label`,
          "Give this question a label.",
        );
      }
      if ("options" in field) {
        const filled = field.options.filter((option) => option.trim());
        if (filled.length === 0) {
          add("error", `${name} has no options`, "Add at least one option.");
        } else if (filled.length < field.options.length) {
          add("warning", `${name} has an empty option`, "An option has no text.");
        } else if (new Set(filled).size < filled.length) {
          add(
            "warning",
            `${name} has the same option twice`,
            "Two options say the same thing.",
          );
        }
      }
      const [low, high] =
        field.type === "number"
          ? [field.min, field.max]
          : field.type === "text" || field.type === "textarea"
            ? [field.minLength, field.maxLength]
            : [];
      if (low !== undefined && high !== undefined && low > high) {
        add(
          "error",
          `${name} can’t be answered`,
          "The minimum is higher than the maximum.",
        );
      }
      if (field.type === "media" && !field.url) {
        add("warning", "A media block is empty", "Choose an image or video.");
      }
      if (field.showIf?.some((rule) => !seen.has(rule.fieldId))) {
        add(
          "warning",
          `${name} has a rule that can’t work`,
          "Its rule uses a question that comes later or was deleted.",
        );
      }
      seen.add(field.id);
    }
  });

  if (questions === 0) {
    problems.unshift({
      severity: "error",
      elementId: null,
      pageId: pages[0]?.id ?? null,
      title: "There are no questions yet",
      where: "Add at least one question",
      fix: "Add at least one question.",
    });
  }
  return problems;
}

/** How many edits separate the live form from the draft. */
export function countChanges(live: FormPage[] | null, draft: FormPage[]) {
  if (!live) return 0;
  const flat = (pages: FormPage[]) => {
    const map = new Map<string, string>();
    pages.forEach((page, p) => {
      map.set(
        page.id,
        JSON.stringify([page.alias, page.description ?? "", p]),
      );
      page.elements.forEach((element, e) => {
        const { order: _order, ...rest } = element;
        map.set(element.id, JSON.stringify([rest, page.id, e]));
      });
    });
    return map;
  };
  const before = flat(live);
  const after = flat(draft);
  let changes = 0;
  for (const [id, value] of after) if (before.get(id) !== value) changes += 1;
  for (const id of before.keys()) if (!after.has(id)) changes += 1;
  return changes;
}
