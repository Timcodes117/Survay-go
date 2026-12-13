import { isLayoutFieldType } from "@/lib/form/element-groups";
import type { AnswerValue } from "@/lib/services/types";
import type { FormField, FormPage } from "@/lib/types";

export interface FormStep {
  key: string;
  /** The page name, with "(continued)" for parts after a page break. */
  title: string;
  description?: string;
  elements: FormField[];
}

/**
 * Turns builder pages into respondent steps. Each page is a step, and a
 * page-break element inside a page starts a new step. Hidden elements and
 * steps with nothing to show are dropped.
 */
export function buildSteps(pages: FormPage[]): FormStep[] {
  const steps: FormStep[] = [];
  for (const page of [...pages].sort((a, b) => a.order - b.order)) {
    const title = page.alias.trim() || `Page ${page.order}`;
    let current: FormStep = {
      key: page.id,
      title,
      description: page.description?.trim() || undefined,
      elements: [],
    };
    for (const element of page.elements) {
      if (element.visible === false) continue;
      if (element.type === "pageBreak") {
        steps.push(current);
        current = {
          key: `${page.id}:${element.id}`,
          title: `${title} (continued)`,
          elements: [],
        };
        continue;
      }
      current.elements.push(element);
    }
    steps.push(current);
  }
  return steps.filter((step) => step.elements.length > 0);
}

export const isAnswerable = (field: FormField) =>
  !isLayoutFieldType(field.type);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s().-]{6,20}$/;

export const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

const isFile = (value: unknown): value is File =>
  typeof File !== "undefined" && value instanceof File;

function matchesAccept(file: File, accept: string[] | undefined) {
  if (!accept || accept.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (!rule) return true;
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/** Returns an error message, or null when the value is acceptable. */
export function validateAnswer(
  field: FormField,
  value: unknown,
): string | null {
  if (!isAnswerable(field)) return null;
  if (isEmpty(value)) {
    return field.required ? "This question is required." : null;
  }

  switch (field.type) {
    case "email":
      return EMAIL_RE.test(String(value).trim())
        ? null
        : "Enter a valid email address.";
    case "phone":
      return PHONE_RE.test(String(value).trim())
        ? null
        : "Enter a valid phone number.";
    case "url": {
      try {
        const url = new URL(String(value).trim());
        return url.protocol === "http:" || url.protocol === "https:"
          ? null
          : "Enter a link starting with https://";
      } catch {
        return "Enter a full link, like https://example.com";
      }
    }
    case "number": {
      const n = Number(value);
      if (!Number.isFinite(n)) return "Enter a number.";
      if (field.min !== undefined && n < field.min)
        return `Enter ${field.min} or more.`;
      if (field.max !== undefined && n > field.max)
        return `Enter ${field.max} or less.`;
      return null;
    }
    case "file":
    case "image": {
      if (!isFile(value)) return null;
      if (field.maxSizeMB && value.size > field.maxSizeMB * 1024 * 1024) {
        return `The file is larger than ${field.maxSizeMB}MB.`;
      }
      const accept =
        field.accept && field.accept.length > 0
          ? field.accept
          : field.type === "image"
            ? ["image/*"]
            : undefined;
      return matchesAccept(value, accept)
        ? null
        : "This file type isn't accepted.";
    }
    default:
      return null;
  }
}

/** Converts in-memory input values into what gets stored. */
export function toAnswerValue(field: FormField, value: unknown): AnswerValue {
  if (isEmpty(value)) return null;
  if (isFile(value)) {
    return {
      kind: "file",
      name: value.name,
      size: value.size,
      type: value.type,
    };
  }
  if (field.type === "number") return Number(value);
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.trim();
  return null;
}
