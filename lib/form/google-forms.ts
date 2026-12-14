import {
  type AddableFieldType,
  createField,
  createPage,
} from "@/lib/form/factories";
import type { FormField, FormPage } from "@/lib/types";

/**
 * Google Forms import: the raw shapes of the Google Forms API (v1
 * `forms.get`) and a pure mapper from them to Survay Go pages.
 *
 * The backend only has to proxy `forms.get` with the user's Google token and
 * return the JSON untouched. All conversion happens here, so the mock and the
 * real API share the same code path.
 * Reference: https://developers.google.com/workspace/forms/api/reference/rest/v1/forms
 */

// ---------------------------------------------------------------------------
// Google Forms API (subset we read)
// ---------------------------------------------------------------------------

export interface GoogleChoiceOption {
  value?: string;
  isOther?: boolean;
  image?: unknown;
  goToAction?: string;
  goToSectionId?: string;
}

export interface GoogleQuestion {
  questionId?: string;
  required?: boolean;
  grading?: unknown;
  choiceQuestion?: {
    type: "RADIO" | "CHECKBOX" | "DROP_DOWN";
    options?: GoogleChoiceOption[];
    shuffle?: boolean;
  };
  textQuestion?: { paragraph?: boolean };
  scaleQuestion?: {
    low?: number;
    high?: number;
    lowLabel?: string;
    highLabel?: string;
  };
  ratingQuestion?: {
    ratingScaleLevel?: number;
    iconType?: "STAR" | "HEART" | "THUMB_UP";
  };
  dateQuestion?: { includeTime?: boolean; includeYear?: boolean };
  timeQuestion?: { duration?: boolean };
  fileUploadQuestion?: {
    folderId?: string;
    types?: string[];
    maxFiles?: number;
    /** int64 serialized as a string, in bytes. */
    maxFileSize?: string;
  };
  rowQuestion?: { title?: string };
}

export interface GoogleItem {
  itemId?: string;
  title?: string;
  description?: string;
  questionItem?: { question: GoogleQuestion; image?: unknown };
  questionGroupItem?: {
    questions?: GoogleQuestion[];
    grid?: {
      columns?: { type?: "RADIO" | "CHECKBOX"; options?: GoogleChoiceOption[] };
    };
    image?: unknown;
  };
  pageBreakItem?: Record<string, never>;
  textItem?: Record<string, never>;
  imageItem?: {
    image?: { contentUri?: string; sourceUri?: string; altText?: string };
  };
  videoItem?: { video?: { youtubeUri?: string }; caption?: string };
}

export interface GoogleForm {
  formId: string;
  info?: { title?: string; documentTitle?: string; description?: string };
  settings?: {
    quizSettings?: { isQuiz?: boolean };
    emailCollectionType?: "DO_NOT_COLLECT" | "VERIFIED" | "RESPONDER_INPUT";
  };
  items?: GoogleItem[];
  responderUri?: string;
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

export type GoogleLinkResult =
  | { ok: true; formId: string }
  | {
      ok: false;
      reason: "empty" | "responder_link" | "short_link" | "not_a_form";
      message: string;
    };

const FORM_PATH =
  /docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/(e\/)?([A-Za-z0-9_-]{20,})/;

/**
 * Pull the form id out of whatever the user pasted. The Forms API needs the
 * editor id (`/forms/d/<id>/edit`); the respondent link (`/d/e/<id>`) and
 * `forms.gle` short links use a different id it can't read.
 */
export function parseGoogleFormLink(input: string): GoogleLinkResult {
  const text = input.trim();
  if (!text) {
    return {
      ok: false,
      reason: "empty",
      message: "Paste a Google Forms link.",
    };
  }
  if (/forms\.gle\//i.test(text)) {
    return {
      ok: false,
      reason: "short_link",
      message:
        "That's a share link for respondents. Open the form in Google Forms and copy the address from your browser instead (it ends in /edit).",
    };
  }
  const match = text.match(FORM_PATH);
  if (match) {
    if (match[1]) {
      return {
        ok: false,
        reason: "responder_link",
        message:
          "That's the link respondents use. Open the form in Google Forms and copy the address from your browser instead (it ends in /edit).",
      };
    }
    return { ok: true, formId: match[2] };
  }
  if (/^[A-Za-z0-9_-]{25,}$/.test(text)) return { ok: true, formId: text };
  return {
    ok: false,
    reason: "not_a_form",
    message: "That doesn't look like a Google Forms link.",
  };
}

// ---------------------------------------------------------------------------
// Mapping
// ---------------------------------------------------------------------------

/**
 * ready: imports as is. adapted: imports with a change worth knowing about.
 * attention: no direct match, the user should check the conversion.
 * unsupported: can't be imported at all.
 */
export type ImportItemStatus =
  | "ready"
  | "adapted"
  | "attention"
  | "unsupported";

export interface ImportConversion {
  id: string;
  label: string;
  /** Survay Go type shown in the review list. */
  fieldType: AddableFieldType;
  fields: FormField[];
}

export interface ImportItem {
  key: string;
  /** Index into `ImportDraft.sections`. */
  section: number;
  kind: "question" | "content";
  /** Google's name for the item type, e.g. "Linear scale". */
  sourceType: string;
  title: string;
  status: ImportItemStatus;
  notes: string[];
  /** First entry is the default. Empty when the item can't be imported. */
  conversions: ImportConversion[];
}

export interface ImportSection {
  title: string;
  description: string;
}

export interface ImportDraft {
  sourceId: string;
  title: string;
  description: string;
  sections: ImportSection[];
  items: ImportItem[];
  /** Things about the whole form that don't carry over. */
  formNotes: string[];
  /** Google collected respondent emails: offer an Email question. */
  collectsEmail: boolean;
}

/** item key -> chosen conversion id, or null to skip it. */
export type ImportSelection = Record<string, string | null>;

let fieldSeq = 0;

function field(
  type: AddableFieldType,
  title: string,
  extra: Record<string, unknown> = {},
): FormField {
  fieldSeq += 1;
  const base = createField(type, fieldSeq);
  return {
    ...base,
    alias: title || base.alias,
    title,
    ...("label" in base ? { label: title } : {}),
    ...extra,
  } as FormField;
}

const FILE_TYPE_ACCEPT: Record<string, string[]> = {
  DOCUMENT: [".doc", ".docx", ".odt", ".txt", ".rtf"],
  PRESENTATION: [".ppt", ".pptx", ".key", ".odp"],
  SPREADSHEET: [".xls", ".xlsx", ".csv", ".ods"],
  DRAWING: [".svg", ".ai", ".eps"],
  PDF: [".pdf"],
  IMAGE: ["image/*"],
  VIDEO: ["video/*"],
  AUDIO: ["audio/*"],
};

const optionValues = (options: GoogleChoiceOption[] = []) =>
  options
    .map((option) => (option.isOther ? "Other" : (option.value ?? "").trim()))
    .filter(Boolean);

function choiceNotes(options: GoogleChoiceOption[] = []) {
  const notes: string[] = [];
  if (options.some((o) => o.isOther)) {
    notes.push(
      "“Other” becomes a regular option, so respondents can't type their own answer.",
    );
  }
  if (options.some((o) => o.goToAction || o.goToSectionId)) {
    notes.push(
      "Jumping to a section based on the answer isn't supported yet, so everyone sees every page.",
    );
  }
  if (options.some((o) => o.image)) {
    notes.push("Option pictures aren't imported.");
  }
  return notes;
}

const scaleOptions = (
  low: number,
  high: number,
  lowLabel?: string,
  highLabel?: string,
) =>
  Array.from({ length: Math.max(high - low + 1, 2) }, (_, i) => {
    const n = low + i;
    if (n === low && lowLabel) return `${n} (${lowLabel})`;
    if (n === high && highLabel) return `${n} (${highLabel})`;
    return String(n);
  });

function mapQuestion(
  q: GoogleQuestion,
  title: string,
  description: string,
): Pick<ImportItem, "sourceType" | "status" | "notes" | "conversions"> {
  const common = { description, required: !!q.required };

  if (q.textQuestion) {
    const paragraph = !!q.textQuestion.paragraph;
    const type = paragraph ? "textarea" : "text";
    return {
      sourceType: paragraph ? "Paragraph" : "Short answer",
      status: "ready",
      notes: [],
      conversions: [
        {
          id: type,
          label: paragraph ? "Long answer" : "Short answer",
          fieldType: type,
          fields: [field(type, title, common)],
        },
      ],
    };
  }

  if (q.choiceQuestion) {
    const { type, options } = q.choiceQuestion;
    const values = optionValues(options);
    const notes = choiceNotes(options);
    const make = (
      t: "radio" | "checkbox" | "select",
      label: string,
    ): ImportConversion => ({
      id: t,
      label,
      fieldType: t,
      fields: [
        field(t, title, {
          ...common,
          options: values.length ? values : ["Option 1"],
        }),
      ],
    });
    const sourceType =
      type === "CHECKBOX"
        ? "Checkboxes"
        : type === "DROP_DOWN"
          ? "Dropdown"
          : "Multiple choice";
    const conversions =
      type === "CHECKBOX"
        ? [make("checkbox", "Checkbox")]
        : type === "DROP_DOWN"
          ? [make("select", "Dropdown"), make("radio", "Radio")]
          : [make("radio", "Radio"), make("select", "Dropdown")];
    return {
      sourceType,
      status: notes.length ? "adapted" : "ready",
      notes,
      conversions,
    };
  }

  if (q.scaleQuestion || q.ratingQuestion) {
    const isRating = !!q.ratingQuestion;
    const low = isRating ? 1 : (q.scaleQuestion?.low ?? 1);
    const high = isRating
      ? (q.ratingQuestion?.ratingScaleLevel ?? 5)
      : (q.scaleQuestion?.high ?? 5);
    const options = isRating
      ? scaleOptions(low, high)
      : scaleOptions(
          low,
          high,
          q.scaleQuestion?.lowLabel,
          q.scaleQuestion?.highLabel,
        );
    return {
      sourceType: isRating ? "Rating" : "Linear scale",
      status: "adapted",
      notes: [
        isRating
          ? `Becomes a choice from 1 to ${high} (Survay Go has no star rating yet).`
          : `Becomes a choice from ${low} to ${high}, with the end labels kept.`,
      ],
      conversions: [
        {
          id: "radio",
          label: "Radio",
          fieldType: "radio",
          fields: [field("radio", title, { ...common, options })],
        },
        {
          id: "select",
          label: "Dropdown",
          fieldType: "select",
          fields: [field("select", title, { ...common, options })],
        },
        {
          id: "number",
          label: "Number",
          fieldType: "number",
          fields: [
            field("number", title, {
              ...common,
              min: low,
              max: high,
              placeholder: `${low}–${high}`,
            }),
          ],
        },
      ],
    };
  }

  if (q.dateQuestion) {
    if (q.dateQuestion.includeTime) {
      return {
        sourceType: "Date and time",
        status: "adapted",
        notes: ["Survay Go asks for the date and the time as two questions."],
        conversions: [
          {
            id: "date+time",
            label: "Date + Time",
            fieldType: "date",
            fields: [
              field("date", title, common),
              field("time", `${title} (time)`, common),
            ],
          },
          {
            id: "date",
            label: "Date only",
            fieldType: "date",
            fields: [field("date", title, common)],
          },
        ],
      };
    }
    return {
      sourceType: "Date",
      status: "ready",
      notes:
        q.dateQuestion.includeYear === false
          ? ["The year will be asked too."]
          : [],
      conversions: [
        {
          id: "date",
          label: "Date",
          fieldType: "date",
          fields: [field("date", title, common)],
        },
      ],
    };
  }

  if (q.timeQuestion) {
    if (q.timeQuestion.duration) {
      return {
        sourceType: "Duration",
        status: "attention",
        notes: ["Survay Go has no duration question. Pick how to ask it."],
        conversions: [
          {
            id: "text",
            label: "Short answer",
            fieldType: "text",
            fields: [
              field("text", title, { ...common, placeholder: "e.g. 1h 30m" }),
            ],
          },
          {
            id: "number",
            label: "Number (minutes)",
            fieldType: "number",
            fields: [
              field("number", `${title} (minutes)`, {
                ...common,
                min: 0,
                max: 1440,
                placeholder: "Minutes",
              }),
            ],
          },
        ],
      };
    }
    return {
      sourceType: "Time",
      status: "ready",
      notes: [],
      conversions: [
        {
          id: "time",
          label: "Time",
          fieldType: "time",
          fields: [field("time", title, common)],
        },
      ],
    };
  }

  if (q.fileUploadQuestion) {
    const { types = [], maxFileSize } = q.fileUploadQuestion;
    const accept = types.includes("ANY")
      ? []
      : types.flatMap((t) => FILE_TYPE_ACCEPT[t] ?? []);
    const bytes = Number(maxFileSize ?? 0);
    const maxSizeMB =
      bytes > 0 ? Math.max(1, Math.round(bytes / 1024 / 1024)) : 10;
    const onlyImages = types.length > 0 && types.every((t) => t === "IMAGE");
    const type = onlyImages ? "image" : "file";
    return {
      sourceType: "File upload",
      status: "adapted",
      notes: [
        "Uploads will be stored by Survay Go, not in the owner's Google Drive.",
      ],
      conversions: [
        {
          id: type,
          label: onlyImages ? "Image upload" : "File upload",
          fieldType: type,
          fields: [
            field(type, title, {
              ...common,
              ...(accept.length ? { accept } : {}),
              maxSizeMB,
            }),
          ],
        },
      ],
    };
  }

  return {
    sourceType: "Unknown question",
    status: "unsupported",
    notes: ["This question type can't be imported."],
    conversions: [],
  };
}

function mapGrid(item: GoogleItem, title: string, description: string) {
  const group = item.questionGroupItem;
  const rows = (group?.questions ?? []).map((q) => ({
    title: q.rowQuestion?.title ?? "",
    required: !!q.required,
  }));
  const columns = optionValues(group?.grid?.columns?.options);
  const isCheckbox = group?.grid?.columns?.type === "CHECKBOX";
  const type = isCheckbox ? "checkbox" : "radio";
  const fields = rows.map((row, i) =>
    field(type, `${title}: ${row.title}`, {
      description: i === 0 ? description : "",
      required: row.required,
      options: columns.length ? columns : ["Option 1"],
    }),
  );
  return {
    sourceType: isCheckbox ? "Checkbox grid" : "Multiple choice grid",
    status: "attention" as const,
    notes: [
      `Survay Go has no grid yet. It can become ${rows.length} separate question${rows.length === 1 ? "" : "s"}, one per row.`,
    ],
    conversions: rows.length
      ? [
          {
            id: "split",
            label: `${rows.length} ${isCheckbox ? "checkbox" : "radio"} questions`,
            fieldType: type as AddableFieldType,
            fields,
          },
        ]
      : [],
  };
}

/** Turn a Google form into a reviewable draft. */
export function mapGoogleForm(form: GoogleForm): ImportDraft {
  const title =
    form.info?.title?.trim() ||
    form.info?.documentTitle?.trim() ||
    "Imported form";
  const description = form.info?.description?.trim() ?? "";
  const sections: ImportSection[] = [{ title, description }];
  const items: ImportItem[] = [];
  const formNotes: string[] = [];

  (form.items ?? []).forEach((item, index) => {
    const key = item.itemId || `item-${index}`;
    const itemTitle = item.title?.trim() ?? "";
    const itemDescription = item.description?.trim() ?? "";
    const section = sections.length - 1;

    if (item.pageBreakItem) {
      sections.push({
        title: itemTitle || `Section ${sections.length + 1}`,
        description: itemDescription,
      });
      return;
    }

    if (item.questionItem) {
      const mapped = mapQuestion(
        item.questionItem.question,
        itemTitle || "Untitled question",
        itemDescription,
      );
      const notes = [...mapped.notes];
      if (item.questionItem.image)
        notes.push("The picture on this question isn't imported.");
      items.push({
        key,
        section,
        kind: "question",
        title: itemTitle || "Untitled question",
        ...mapped,
        notes,
        status:
          mapped.status === "ready" && notes.length ? "adapted" : mapped.status,
      });
      return;
    }

    if (item.questionGroupItem) {
      const mapped = mapGrid(
        item,
        itemTitle || "Untitled grid",
        itemDescription,
      );
      items.push({
        key,
        section,
        kind: "question",
        title: itemTitle || "Untitled grid",
        ...mapped,
      });
      return;
    }

    if (item.textItem) {
      const fields = itemDescription
        ? [
            field("headingDescriptionGroup", itemTitle, {
              heading: itemTitle,
              text: itemDescription,
            }),
          ]
        : [field("heading", itemTitle, { level: 3 })];
      items.push({
        key,
        section,
        kind: "content",
        sourceType: "Title and description",
        title: itemTitle || "Text",
        status: "ready",
        notes: [],
        conversions: [
          {
            id: "text",
            label: itemDescription ? "Heading + Description" : "Heading",
            fieldType: itemDescription ? "headingDescriptionGroup" : "heading",
            fields,
          },
        ],
      });
      return;
    }

    if (item.imageItem) {
      const url =
        item.imageItem.image?.sourceUri || item.imageItem.image?.contentUri;
      items.push({
        key,
        section,
        kind: "content",
        sourceType: "Image",
        title: itemTitle || item.imageItem.image?.altText || "Image",
        status: "adapted",
        notes: [
          "Google's image links expire. Replace it with your own upload after importing.",
        ],
        conversions: url
          ? [
              {
                id: "media",
                label: "Media",
                fieldType: "media",
                fields: [
                  field("media", itemTitle || "Image", {
                    mediaType: "image",
                    url,
                  }),
                ],
              },
            ]
          : [],
      });
      return;
    }

    if (item.videoItem) {
      const url = item.videoItem.video?.youtubeUri;
      items.push({
        key,
        section,
        kind: "content",
        sourceType: "Video",
        title: itemTitle || "Video",
        status: url ? "ready" : "unsupported",
        notes: url
          ? []
          : ["This video has no YouTube link, so it can't be imported."],
        conversions: url
          ? [
              {
                id: "media",
                label: "Media",
                fieldType: "media",
                fields: [
                  field("media", itemTitle || "Video", {
                    mediaType: "video",
                    url,
                  }),
                ],
              },
            ]
          : [],
      });
      return;
    }

    items.push({
      key,
      section,
      kind: "content",
      sourceType: "Unknown item",
      title: itemTitle || "Untitled item",
      status: "unsupported",
      notes: ["This item type can't be imported."],
      conversions: [],
    });
  });

  if (form.settings?.quizSettings?.isQuiz) {
    formNotes.push(
      "This is a quiz. Points, answer keys and feedback aren't imported.",
    );
  }
  if (
    items.some((i) => i.notes.some((n) => n.startsWith("Jumping to a section")))
  ) {
    formNotes.push(
      "Section jumps based on answers are dropped. Everyone will see every page.",
    );
  }
  formNotes.push(
    "Responses already collected stay in Google Forms. Only the questions are copied.",
  );

  const collectsEmail =
    !!form.settings?.emailCollectionType &&
    form.settings.emailCollectionType !== "DO_NOT_COLLECT";

  return {
    sourceId: form.formId,
    title,
    description,
    sections,
    items,
    formNotes,
    collectsEmail,
  };
}

/** Default choice for each item: its first conversion, or skipped. */
export function defaultSelection(draft: ImportDraft): ImportSelection {
  return Object.fromEntries(
    draft.items.map((item) => [item.key, item.conversions[0]?.id ?? null]),
  );
}

const cloneFields = (fields: FormField[]) =>
  fields.map((f) => {
    fieldSeq += 1;
    return {
      ...JSON.parse(JSON.stringify(f)),
      id: `el-import-${Date.now().toString(36)}-${fieldSeq}`,
    } as FormField;
  });

/** Build editor pages from the draft and the user's choices. */
export function buildImportPages(
  draft: ImportDraft,
  selection: ImportSelection,
  options: { addEmailQuestion?: boolean; startOrder?: number } = {},
): FormPage[] {
  const startOrder = options.startOrder ?? 1;
  const pages = draft.sections.map((section, index) => {
    const page = createPage(startOrder + index);
    return {
      ...page,
      alias: section.title,
      ...(section.description ? { description: section.description } : {}),
      elements: [] as FormField[],
    };
  });

  if (options.addEmailQuestion) {
    pages[0].elements.push(
      field("email", "Email", {
        required: true,
        placeholder: "name@example.com",
      }),
    );
  }

  for (const item of draft.items) {
    const choice = selection[item.key];
    if (!choice) continue;
    const conversion = item.conversions.find((c) => c.id === choice);
    if (!conversion) continue;
    pages[item.section].elements.push(...cloneFields(conversion.fields));
  }

  const kept = pages.filter(
    (page, index) => index === 0 || page.elements.length > 0,
  );
  return kept.map((page, index) => ({
    ...page,
    order: startOrder + index,
    elements: page.elements.map((el, i) => ({ ...el, order: i + 1 })),
  }));
}

/** Questions (not content) that the selection will create. */
export function countImportedQuestions(
  draft: ImportDraft,
  selection: ImportSelection,
) {
  return draft.items.reduce((sum, item) => {
    if (item.kind !== "question") return sum;
    const conversion = item.conversions.find(
      (c) => c.id === selection[item.key],
    );
    return sum + (conversion?.fields.length ?? 0);
  }, 0);
}
