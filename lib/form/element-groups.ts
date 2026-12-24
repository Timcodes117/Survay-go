import type { AddableFieldType } from "./factories";

/** Everyday names, used everywhere a question type is shown. */
export const TYPE_LABELS: Record<AddableFieldType, string> = {
  text: "Short answer",
  textarea: "Long answer",
  email: "Email",
  phone: "Phone",
  number: "Number",
  url: "Link",
  address: "Address",
  radio: "Radio",
  checkbox: "Checkboxes",
  select: "Dropdown",
  rating: "Rating",
  scale: "Scale",
  date: "Date",
  time: "Time",
  file: "File upload",
  image: "Image upload",
  signature: "Signature",
  headingDescriptionGroup: "Heading and text",
  heading: "Heading",
  description: "Text",
  markdown: "Formatted text",
  media: "Media",
  divider: "Divider",
  pageBreak: "Page break",
};

export const typeLabel = (type: string) =>
  TYPE_LABELS[type as AddableFieldType] ?? "Question";

/** Other words people search for. */
const SEARCH_WORDS: Partial<Record<AddableFieldType, string>> = {
  text: "name input single line",
  textarea: "paragraph comment multi line",
  phone: "mobile telephone",
  number: "amount quantity age",
  url: "website url",
  radio: "multiple choice single select one",
  checkbox: "multiple choice multi select many tick",
  select: "list single select",
  rating: "stars score",
  scale: "nps likert linear recommend",
  date: "calendar day",
  file: "attachment document cv resume pdf",
  image: "photo picture",
  signature: "sign",
  headingDescriptionGroup: "title section description",
  markdown: "text paragraph markdown rich links",
  media: "image video picture youtube",
  divider: "line separator",
  pageBreak: "split section",
};

export const ELEMENT_GROUPS: { label: string; items: AddableFieldType[] }[] = [
  {
    label: "Text",
    items: ["text", "textarea", "email", "phone", "number", "url", "address"],
  },
  {
    label: "Choice",
    items: ["radio", "checkbox", "select", "rating", "scale", "date", "time"],
  },
  {
    label: "More",
    items: [
      "file",
      "image",
      "signature",
      "headingDescriptionGroup",
      "markdown",
      "media",
      "divider",
      "pageBreak",
    ],
  },
];

const LAYOUT_FIELD_TYPES: ReadonlySet<string> = new Set([
  "heading",
  "description",
  "markdown",
  "headingDescriptionGroup",
  "divider",
  "media",
  "pageBreak",
]);

/** Layout & display elements (headings, dividers, media…) collect no answer. */
export const isLayoutFieldType = (type: string) => LAYOUT_FIELD_TYPES.has(type);

export const matchesType = (type: AddableFieldType, query: string) => {
  const needle = query.trim().toLowerCase();
  return `${TYPE_LABELS[type]} ${SEARCH_WORDS[type] ?? ""}`
    .toLowerCase()
    .split(" ")
    .some((_, i, all) => all.slice(i).join(" ").startsWith(needle));
};
