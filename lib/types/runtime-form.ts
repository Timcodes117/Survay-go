import type {
  BaseField,
  FormField,
  FormPage,
  ShowCondition,
} from "./index";

export type ValidationSeverity = "error" | "warning";

export interface ValidationIssue {
  code: string;
  fieldPath: string;
  message: string;
  severity: ValidationSeverity;
}

export interface FormValidationResult {
  ok: boolean;
  value: FormPage[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

const FIELD_TYPES: ReadonlySet<string> = new Set([
  "text",
  "textarea",
  "number",
  "email",
  "password",
  "phone",
  "radio",
  "checkbox",
  "select",
  "rating",
  "scale",
  "file",
  "image",
  "signature",
  "heading",
  "description",
  "markdown",
  "headingDescriptionGroup",
  "divider",
  "media",
  "pageBreak",
  "date",
  "time",
  "address",
  "url",
]);

const toRecord = (value: unknown): Record<string, unknown> | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
};

const toStringWithDefault = (value: unknown, fallback: string): string => {
  if (typeof value === "string" && value.trim().length > 0) return value;
  return fallback;
};

const toBooleanWithDefault = (value: unknown, fallback: boolean): boolean => {
  if (typeof value === "boolean") return value;
  return fallback;
};

const toNumberOrUndefined = (value: unknown): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return undefined;
};

const toStringArrayOrUndefined = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  return value.filter((entry): entry is string => typeof entry === "string");
};

/** Keeps an empty string: "no text yet" is a state the editor shows. */
const toText = (value: unknown, fallback: string): string =>
  typeof value === "string" ? value : fallback;

const toPositiveInt = (value: unknown): number | undefined => {
  const n = toNumberOrUndefined(value);
  return n !== undefined && n >= 1 ? Math.round(n) : undefined;
};

const toShowConditions = (value: unknown): ShowCondition[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const conditions = value.flatMap((raw): ShowCondition[] => {
    const rule = toRecord(raw);
    if (!rule || typeof rule.fieldId !== "string") return [];
    const op =
      rule.op === "isNot" || rule.op === "answered" ? rule.op : "is";
    return [
      {
        fieldId: rule.fieldId,
        op,
        ...(typeof rule.value === "string" ? { value: rule.value } : {}),
      },
    ];
  });
  return conditions.length > 0 ? conditions : undefined;
};

const isDefaultValue = (value: unknown): value is BaseField["defaultValue"] =>
  value === null ||
  typeof value === "string" ||
  typeof value === "boolean" ||
  (typeof value === "number" && Number.isFinite(value));

/** Drop keys whose value is `undefined` so `"key" in field` reflects real data. */
const stripUndefined = <T extends object>(value: T): T =>
  Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as T;

const normalizeFieldShape = (
  rawField: unknown,
  pageIndex: number,
  fieldIndex: number,
  warnings: ValidationIssue[],
  errors: ValidationIssue[],
): FormField => {
  const fieldPath = `pages[${pageIndex}].elements[${fieldIndex}]`;
  const fallbackId = `unknown-${pageIndex + 1}-${fieldIndex + 1}`;
  const fallbackAlias = `Field ${fieldIndex + 1}`;
  const fallbackTitle = `Field ${fieldIndex + 1}`;

  const fieldRecord = toRecord(rawField);
  if (!fieldRecord) {
    errors.push({
      code: "field.invalid_shape",
      fieldPath,
      message: "Field must be an object.",
      severity: "error",
    });
    return {
      id: fallbackId,
      type: "description",
      alias: fallbackAlias,
      order: fieldIndex + 1,
      title: fallbackTitle,
      description: "Recovered from invalid field shape.",
      text: "Unsupported field payload.",
      visible: true,
    };
  }

  const rawType = fieldRecord.type;
  const type = typeof rawType === "string" ? rawType : "description";
  const base = {
    id: toStringWithDefault(fieldRecord.id, fallbackId),
    type,
    alias: toStringWithDefault(fieldRecord.alias, fallbackAlias),
    order: toNumberOrUndefined(fieldRecord.order) ?? fieldIndex + 1,
    title: toText(fieldRecord.title, fallbackTitle),
    description: toStringWithDefault(fieldRecord.description, ""),
    label:
      typeof fieldRecord.label === "string" &&
      fieldRecord.label.trim().length > 0
        ? fieldRecord.label
        : undefined,
    placeholder:
      typeof fieldRecord.placeholder === "string" &&
      fieldRecord.placeholder.trim().length > 0
        ? fieldRecord.placeholder
        : undefined,
    required: toBooleanWithDefault(fieldRecord.required, false),
    visible: toBooleanWithDefault(fieldRecord.visible, true),
    helpText:
      typeof fieldRecord.helpText === "string" &&
      fieldRecord.helpText.trim().length > 0
        ? fieldRecord.helpText
        : undefined,
    width: fieldRecord.width === "half" ? ("half" as const) : undefined,
    showIf: toShowConditions(fieldRecord.showIf),
    defaultValue: isDefaultValue(fieldRecord.defaultValue)
      ? fieldRecord.defaultValue
      : undefined,
  };

  if (!FIELD_TYPES.has(type)) {
    warnings.push({
      code: "field.unknown_type",
      fieldPath: `${fieldPath}.type`,
      message: `Unknown field type "${String(rawType)}". Falling back to "description".`,
      severity: "warning",
    });
    return {
      ...base,
      type: "description",
      text: `Unsupported field type: ${String(rawType)}`,
    };
  }

  switch (type) {
    case "number":
      return {
        ...base,
        type,
        min: toNumberOrUndefined(fieldRecord.min),
        max: toNumberOrUndefined(fieldRecord.max),
        step: toNumberOrUndefined(fieldRecord.step),
      };
    case "radio":
    case "checkbox":
    case "select":
      return {
        ...base,
        type,
        options: toStringArrayOrUndefined(fieldRecord.options) ?? [],
        allowOther: fieldRecord.allowOther === true ? true : undefined,
        shuffle: fieldRecord.shuffle === true ? true : undefined,
      };
    case "rating":
      return {
        ...base,
        type,
        max: Math.min(10, Math.max(3, toPositiveInt(fieldRecord.max) ?? 5)),
      };
    case "scale": {
      const min = Math.round(toNumberOrUndefined(fieldRecord.min) ?? 0);
      const max = Math.round(toNumberOrUndefined(fieldRecord.max) ?? 10);
      return {
        ...base,
        type,
        min,
        max: Math.min(min + 10, Math.max(min + 1, max)),
        minLabel: toText(fieldRecord.minLabel, "") || undefined,
        maxLabel: toText(fieldRecord.maxLabel, "") || undefined,
      };
    }
    case "file":
    case "image":
      return {
        ...base,
        type,
        accept: toStringArrayOrUndefined(fieldRecord.accept),
        maxSizeMB: toNumberOrUndefined(fieldRecord.maxSizeMB),
      };
    case "signature":
      return { ...base, type };
    case "heading": {
      const level = toNumberOrUndefined(fieldRecord.level);
      const normalizedLevel =
        level && level >= 1 && level <= 6
          ? (level as 1 | 2 | 3 | 4 | 5 | 6)
          : 2;
      return { ...base, type, level: normalizedLevel };
    }
    case "description":
      return {
        ...base,
        type,
        text: toStringWithDefault(fieldRecord.text, ""),
      };
    case "markdown":
      return {
        ...base,
        type,
        content: toStringWithDefault(fieldRecord.content, ""),
      };
    case "headingDescriptionGroup":
      return {
        ...base,
        type,
        heading: toStringWithDefault(
          fieldRecord.heading,
          base.label ?? base.title,
        ),
        text: toStringWithDefault(fieldRecord.text, ""),
        gapY: toNumberOrUndefined(fieldRecord.gapY) ?? 8,
      };
    case "divider":
    case "pageBreak":
      return { ...base, type };
    case "media": {
      const mediaType = fieldRecord.mediaType === "video" ? "video" : "image";
      const imageFit = fieldRecord.imageFit === "contain" ? "contain" : "cover";
      const imageWidth = fieldRecord.imageWidth === "fixed" ? "fixed" : "full";
      const rawHeight = toNumberOrUndefined(fieldRecord.imageHeightPx);
      const rawRadius = toNumberOrUndefined(fieldRecord.imageBorderRadiusPx);
      const imageHeightPx =
        rawHeight !== undefined && rawHeight >= 1 ? rawHeight : undefined;
      const imageBorderRadiusPx =
        rawRadius !== undefined && rawRadius >= 0 ? rawRadius : undefined;
      return {
        ...base,
        type,
        mediaType,
        url: typeof fieldRecord.url === "string" ? fieldRecord.url : undefined,
        imageFit,
        imageWidth,
        imageHeightPx,
        imageBorderRadiusPx,
      };
    }
    case "address":
      return {
        ...base,
        type,
        fields: toStringArrayOrUndefined(fieldRecord.fields),
      };
    case "text":
    case "textarea":
      return {
        ...base,
        type,
        minLength: toPositiveInt(fieldRecord.minLength),
        maxLength: toPositiveInt(fieldRecord.maxLength),
      };
    case "email":
    case "password":
    case "phone":
    case "date":
    case "time":
    case "url":
      return { ...base, type };
    default:
      return {
        ...base,
        type: "description",
        text: `Unsupported field type: ${type}`,
      };
  }
};

const normalizeField = (
  ...args: Parameters<typeof normalizeFieldShape>
): FormField => stripUndefined(normalizeFieldShape(...args));

/**
 * Make ids unique across the whole form. Duplicate ids (e.g. from a pasted or
 * AI-generated payload) break React keys, selection and drag-and-drop.
 */
const dedupeIds = (
  pages: FormPage[],
  warnings: ValidationIssue[],
): FormPage[] => {
  const seenPageIds = new Set<string>();
  const seenElementIds = new Set<string>();
  const uniqueId = (id: string, seen: Set<string>) => {
    let candidate = id;
    let suffix = 2;
    while (seen.has(candidate)) {
      candidate = `${id}-${suffix}`;
      suffix++;
    }
    seen.add(candidate);
    return candidate;
  };

  return pages.map((page, pageIndex) => {
    const pageId = uniqueId(page.id, seenPageIds);
    if (pageId !== page.id) {
      warnings.push({
        code: "page.duplicate_id",
        fieldPath: `pages[${pageIndex}].id`,
        message: `Duplicate page id "${page.id}" renamed to "${pageId}".`,
        severity: "warning",
      });
    }
    return {
      ...page,
      id: pageId,
      elements: page.elements.map((element, fieldIndex) => {
        const elementId = uniqueId(element.id, seenElementIds);
        if (elementId === element.id) return element;
        warnings.push({
          code: "field.duplicate_id",
          fieldPath: `pages[${pageIndex}].elements[${fieldIndex}].id`,
          message: `Duplicate field id "${element.id}" renamed to "${elementId}".`,
          severity: "warning",
        });
        return { ...element, id: elementId };
      }),
    };
  });
};

export const validateAndNormalizeForm = (
  payload: unknown,
): FormValidationResult => {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!Array.isArray(payload)) {
    errors.push({
      code: "form.invalid_shape",
      fieldPath: "pages",
      message: "Form pages payload must be an array.",
      severity: "error",
    });
    return { ok: false, value: [], errors, warnings };
  }

  const normalizedPages: FormPage[] = payload.map((rawPage, pageIndex) => {
    const pagePath = `pages[${pageIndex}]`;
    const pageRecord = toRecord(rawPage);
    if (!pageRecord) {
      errors.push({
        code: "page.invalid_shape",
        fieldPath: pagePath,
        message: "Page must be an object.",
        severity: "error",
      });
      return {
        id: `page-${pageIndex + 1}`,
        alias: `Page ${pageIndex + 1}`,
        order: pageIndex + 1,
        elements: [],
      };
    }

    const rawElements = Array.isArray(pageRecord.elements)
      ? pageRecord.elements
      : [];
    if (!Array.isArray(pageRecord.elements)) {
      warnings.push({
        code: "page.elements_missing",
        fieldPath: `${pagePath}.elements`,
        message: "Page elements missing or invalid; defaulted to empty array.",
        severity: "warning",
      });
    }

    return {
      id: toStringWithDefault(pageRecord.id, `page-${pageIndex + 1}`),
      alias: toText(pageRecord.alias, `Page ${pageIndex + 1}`),
      ...(typeof pageRecord.description === "string" &&
      pageRecord.description.trim()
        ? { description: pageRecord.description }
        : {}),
      order: toNumberOrUndefined(pageRecord.order) ?? pageIndex + 1,
      elements: rawElements.map((rawField, fieldIndex) =>
        normalizeField(rawField, pageIndex, fieldIndex, warnings, errors),
      ),
    };
  });

  return {
    ok: errors.length === 0,
    value: dedupeIds(normalizedPages, warnings),
    errors,
    warnings,
  };
};
