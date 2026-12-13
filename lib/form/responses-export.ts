import { formatBytes } from "@/lib/format";
import type { AnswerValue, FormResponse } from "@/lib/services/types";
import type { FormField } from "@/lib/types";

export function formatAnswer(value: AnswerValue | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  if (typeof value === "object") {
    return `${value.name} (${formatBytes(value.size)})`;
  }
  return String(value);
}

const csvCell = (raw: string) =>
  /[",\n\r]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;

export function responsesToCsv(
  responses: FormResponse[],
  fields: Pick<FormField, "id" | "title">[],
) {
  const header = ["Response ID", "Submitted at", ...fields.map((f) => f.title)];
  const rows = responses.map((response) => [
    response.id,
    new Date(response.submittedAt).toISOString(),
    ...fields.map((field) => {
      const value = response.answers[field.id];
      return value === null || value === undefined ? "" : formatAnswer(value);
    }),
  ]);
  return [header, ...rows]
    .map((row) => row.map((cell) => csvCell(String(cell))).join(","))
    .join("\r\n");
}

export function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fileSafe = (name: string) =>
  name
    .replace(/[^\w-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "form";

export type RangeKey = "24h" | "7d" | "30d";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Buckets submissions for the trend chart. */
export function buildTrend(
  responses: FormResponse[],
  range: RangeKey,
  now = Date.now(),
) {
  const config =
    range === "24h"
      ? { buckets: 6, size: 4 * HOUR }
      : range === "7d"
        ? { buckets: 7, size: DAY }
        : { buckets: 30, size: DAY };

  // Align day buckets to local midnight so labels read naturally.
  const end =
    range === "24h"
      ? now
      : (() => {
          const d = new Date(now);
          d.setHours(24, 0, 0, 0);
          return d.getTime();
        })();
  const start = end - config.buckets * config.size;

  const points = Array.from({ length: config.buckets }, (_, i) => {
    const bucketStart = start + i * config.size;
    const date = new Date(bucketStart);
    const label =
      range === "24h"
        ? i === config.buckets - 1
          ? "Now"
          : date.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
            })
        : range === "7d"
          ? date.toLocaleDateString(undefined, { weekday: "short" })
          : date.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            });
    return { label, responses: 0 };
  });

  for (const response of responses) {
    if (response.submittedAt < start || response.submittedAt >= end) continue;
    const index = Math.floor((response.submittedAt - start) / config.size);
    if (points[index]) points[index].responses += 1;
  }
  return points;
}
