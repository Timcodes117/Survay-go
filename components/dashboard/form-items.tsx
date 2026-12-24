"use client";

import { Link2 } from "lucide-react";
import Link from "next/link";
import {
  copyFormLink,
  FormActionsButton,
} from "@/components/dashboard/form-actions";
import { FormSwatch, FormThumb } from "@/components/dashboard/form-thumb";
import { Button } from "@/components/ui/button";
import { StatusChip } from "@/components/ui/chip";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable, Td, Th } from "@/components/ui/table";
import { plural, timeAgo } from "@/lib/format";
import type { FormSummary } from "@/lib/services";
import { cn } from "@/lib/utils";

const editorHref = (form: FormSummary) => `/dashboard/${form.id}/editor`;

/** Link that covers its whole card, so the card is one big target. */
function CoverLink({
  form,
  className,
}: {
  form: FormSummary;
  className?: string;
}) {
  return (
    <Link
      href={editorHref(form)}
      className={cn(
        "block truncate outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring/60",
        className,
      )}
    >
      {form.title}
    </Link>
  );
}

export function FormCard({ form }: { form: FormSummary }) {
  return (
    <article className="relative rounded-[18px] border bg-card p-2.5 transition-shadow hover:shadow-soft">
      <FormThumb id={form.id} />
      <div className="px-2 pt-3.5 pb-1.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 text-[15px] font-semibold">
            <CoverLink form={form} />
          </h2>
          <span className="relative">
            <FormActionsButton form={form} />
          </span>
        </div>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Edited {timeAgo(form.updatedAt)}
        </p>
        <div className="mt-3.5 flex items-center justify-between gap-2 text-[13px]">
          <span className="truncate text-muted-foreground">
            {plural(form.fieldCount, "question")} ·{" "}
            {plural(form.responseCount, "response")}
          </span>
          <StatusChip status={form.status} />
        </div>
      </div>
    </article>
  );
}

/** Row on phones. */
export function FormRow({ form, note }: { form: FormSummary; note?: string }) {
  const lead =
    form.status === "published"
      ? plural(form.responseCount, "response")
      : "Draft";
  return (
    <article className="relative flex items-center gap-3 rounded-2xl border bg-card p-3 pr-1.5">
      <FormSwatch id={form.id} className="size-14 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-semibold">
          <CoverLink form={form} />
        </h2>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
          {note ?? `${lead} · ${timeAgo(form.updatedAt)}`}
        </p>
      </div>
      <StatusChip status={form.status} />
      <span className="relative -ml-1.5">
        <FormActionsButton form={form} />
      </span>
    </article>
  );
}

export function FormTable({ forms }: { forms: FormSummary[] }) {
  return (
    <DataTable>
      <thead>
        <tr>
          <Th>Name</Th>
          <Th>Status</Th>
          <Th>Questions</Th>
          <Th>Responses</Th>
          <Th>Last edited</Th>
          <Th>
            <span className="sr-only">Actions</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {forms.map((form) => (
          <tr key={form.id} className="group hover:bg-muted">
            <Td className="max-w-80">
              <Link
                href={editorHref(form)}
                className="flex items-center gap-3 rounded font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <FormSwatch id={form.id} />
                <span className="truncate">{form.title}</span>
              </Link>
            </Td>
            <Td>
              <StatusChip status={form.status} />
            </Td>
            <Td>{form.fieldCount}</Td>
            <Td>{form.responseCount.toLocaleString("en")}</Td>
            <Td className="text-muted-foreground">{timeAgo(form.updatedAt)}</Td>
            <Td className="text-right">
              {form.status === "published" ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Copy link to ${form.title}`}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  onClick={() => void copyFormLink(form.id)}
                >
                  <Link2 />
                </Button>
              ) : null}
              <FormActionsButton form={form} />
            </Td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

const CARDS = ["a", "b", "c", "d", "e", "f"];

export function FormsSkeleton() {
  return (
    <div aria-hidden>
      <div className="grid grid-cols-2 gap-4 max-sm:hidden lg:grid-cols-3">
        {CARDS.map((key) => (
          <div key={key} className="rounded-[18px] border bg-card p-2.5">
            <Skeleton className="h-[150px] rounded-xl" />
            <div className="px-2 pt-4 pb-2">
              <Skeleton className="h-3.5 w-3/5" />
              <Skeleton className="mt-2.5 h-[11px] w-2/5" />
              <div className="mt-[18px] flex justify-between">
                <Skeleton className="h-[11px] w-[45%]" />
                <Skeleton className="h-5 w-12 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:hidden">
        {CARDS.slice(1).map((key) => (
          <div
            key={key}
            className="flex items-center gap-3 rounded-2xl border bg-card p-3"
          >
            <Skeleton className="size-14 rounded-xl" />
            <span className="flex-1">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="mt-2 h-2.5 w-1/2" />
            </span>
            <Skeleton className="h-5 w-12 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
