import type { CSSProperties } from "react";
import { hashOf } from "@/components/person-avatar";
import { cn } from "@/lib/utils";

const INKS = ["#1d4ed8", "#c2620f", "#0f6b5a", "#5f5f69", "#5b3ba6", "#b4234a"];

/** Colour variables for one form. The same form always gets the same colour. */
function inkStyle(id: string): CSSProperties {
  const ink = INKS[hashOf(id) % INKS.length];
  return {
    "--ink": `color-mix(in srgb, #fff var(--thumb-lift), ${ink})`,
    "--wash": `color-mix(in srgb, ${ink} var(--thumb-tint), var(--thumb-paper))`,
    "--line":
      "color-mix(in srgb, var(--ink) var(--thumb-line), var(--thumb-paper))",
  } as CSSProperties;
}

/** Small square used in lists. */
export function FormSwatch({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      style={inkStyle(id)}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg bg-(--wash)",
        className,
      )}
    >
      <span className="h-1 w-[45%] rounded-full bg-(--ink)" />
    </span>
  );
}

const Row = ({ className }: { className?: string }) => (
  <div className={cn("mt-2 h-5 rounded-md bg-(--line)", className)} />
);

const Pill = ({ on, width }: { on?: boolean; width: number }) => (
  <span
    style={{ width }}
    className={cn("h-3.5 rounded-full", on ? "bg-(--ink)" : "bg-(--line)")}
  />
);

const Cell = ({ on, className }: { on?: boolean; className?: string }) => (
  <span
    className={cn(
      "h-5 flex-1 rounded-[5px]",
      on ? "bg-(--ink)" : "bg-(--line)",
      className,
    )}
  />
);

const LAYOUTS = [
  <>
    <Row className="mt-3" />
    <div className="mt-2.5 flex gap-1.5">
      <Pill on width={38} />
      <Pill width={46} />
      <Pill width={30} />
    </div>
    <Row className="mt-2.5" />
  </>,
  <>
    <Row className="mt-3" />
    <Row />
    <Row />
  </>,
  <>
    <div className="mt-2.5 flex gap-1.5">
      <Cell />
      <Cell />
      <Cell />
      <Cell on />
      <Cell />
    </div>
    <Row className="mt-3 h-[34px]" />
    <Row />
  </>,
  [58, 72, 46, 60].map((width, index) => (
    <div key={width} className="mt-2.5 flex items-center gap-[7px]">
      <span
        className={cn(
          "size-[11px] shrink-0 rounded-full",
          index === 1 ? "bg-(--ink)" : "bg-(--line)",
        )}
      />
      <span
        style={{ width: `${width}%` }}
        className="h-1.5 rounded-full bg-(--line)"
      />
    </div>
  )),
  <>
    <div className="mt-3 h-11 rounded-lg border-[1.5px] border-dashed border-[color-mix(in_srgb,var(--ink)_40%,var(--thumb-paper))]" />
    <Row />
  </>,
  ["a2", "b1 b4", "c"].map((marks, row) => (
    <div key={marks} className="mt-2.5 flex gap-1">
      {["0", "1", "2", "3", "4", "5", "6"].map((column) => (
        <Cell
          key={column}
          on={marks.includes(`${"abc"[row]}${column}`)}
          className="h-[15px]"
        />
      ))}
    </div>
  )),
];

/** A small drawing of a form for its dashboard card. */
export function FormThumb({ id }: { id: string }) {
  return (
    <div
      aria-hidden
      style={inkStyle(id)}
      className="flex h-[150px] justify-center overflow-hidden rounded-xl bg-(--wash) pt-[26px]"
    >
      <div className="h-40 w-[62%] rounded-t-[10px] bg-(--thumb-paper) px-[18px] py-4 shadow-[0_8px_24px_-12px_rgba(10,10,15,.22)]">
        <div className="h-2 w-[52%] rounded-full bg-(--ink)" />
        <div className="mt-2 h-1.5 w-[78%] rounded-full bg-[color-mix(in_srgb,var(--ink)_18%,var(--thumb-paper))]" />
        {LAYOUTS[hashOf(id) % LAYOUTS.length]}
      </div>
    </div>
  );
}
