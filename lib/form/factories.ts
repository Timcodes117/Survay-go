import type { FormField, FormPage } from "@/lib/types";

export type AddableFieldType =
  | "headingDescriptionGroup"
  | "heading"
  | "description"
  | "markdown"
  | "divider"
  | "media"
  | "pageBreak"
  | "text"
  | "textarea"
  | "number"
  | "email"
  | "phone"
  | "radio"
  | "checkbox"
  | "select"
  | "rating"
  | "scale"
  | "file"
  | "image"
  | "signature"
  | "date"
  | "time"
  | "address"
  | "url";

const makeId = (prefix: string) =>
  `${prefix}-${typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;

/**
 * Starting labels. Types that could ask anything start blank, so the editor
 * asks for one; the rest have an obvious question.
 */
const STARTING_TITLE: Partial<Record<AddableFieldType, string>> = {
  headingDescriptionGroup: "Heading",
  heading: "Heading",
  description: "Text",
  markdown: "Formatted text",
  divider: "Divider",
  media: "Media",
  pageBreak: "Page break",
  email: "Email address",
  phone: "Phone number",
  file: "Upload a file",
  image: "Upload an image",
  signature: "Sign here",
  date: "Date",
  time: "Time",
  address: "Address",
  url: "Website",
};

export function createField(type: AddableFieldType, order: number): FormField {
  const title = STARTING_TITLE[type] ?? "";
  const common = {
    id: makeId("el"),
    alias: title,
    order,
    title,
    description: "",
    visible: true as const,
  };

  switch (type) {
    case "headingDescriptionGroup":
      return { ...common, type, heading: "New section", text: "", gapY: 6 };
    case "heading":
      return { ...common, type, label: "New section", level: 2 };
    case "description":
      return { ...common, type, text: "Write something helpful here." };
    case "markdown":
      return {
        ...common,
        type,
        content: "Write something helpful here, with **bold** and links.",
      };
    case "media":
      return { ...common, type, mediaType: "image", imageFit: "cover" };
    case "text":
      return { ...common, type, placeholder: "Short answer" };
    case "textarea":
      return { ...common, type, placeholder: "Take your time" };
    case "number":
      return { ...common, type, placeholder: "0" };
    case "email":
      return { ...common, type, placeholder: "you@company.com" };
    case "phone":
      return { ...common, type, placeholder: "+44 20 7946 0000" };
    case "radio":
    case "checkbox":
    case "select":
      return { ...common, type, options: ["Option 1", "Option 2"] };
    case "rating":
      return { ...common, type, max: 5 };
    case "scale":
      return { ...common, type, min: 0, max: 10 };
    case "file":
      return {
        ...common,
        type,
        accept: [".pdf", ".doc", ".docx"],
        maxSizeMB: 10,
      };
    case "image":
      return {
        ...common,
        type,
        accept: ["image/jpeg", "image/png"],
        maxSizeMB: 5,
      };
    case "address":
      return { ...common, type, placeholder: "Street, city and postcode" };
    case "url":
      return { ...common, type, placeholder: "https://" };
    default:
      return { ...common, type };
  }
}

export function createPage(order: number, alias = ""): FormPage {
  return { id: makeId("page"), alias, order, elements: [] };
}

/** A copy with its own id, for Duplicate. */
export const copyField = (field: FormField): FormField => ({
  ...(JSON.parse(JSON.stringify(field)) as FormField),
  id: makeId("el"),
});

/** Turns a question into another type, keeping everything that still fits. */
export function convertField(
  field: FormField,
  type: AddableFieldType,
): FormField {
  const next = createField(type, field.order);
  const carried = {
    id: field.id,
    alias: field.alias,
    title: field.title,
    description: field.description,
    ...(field.required ? { required: true } : {}),
    ...(field.width ? { width: field.width } : {}),
    ...(field.showIf ? { showIf: field.showIf } : {}),
  };
  if ("options" in field && "options" in next) {
    return {
      ...next,
      ...carried,
      options: field.options,
      allowOther: field.allowOther,
      shuffle: field.shuffle,
    } as FormField;
  }
  return { ...next, ...carried } as FormField;
}
