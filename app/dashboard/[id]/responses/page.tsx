"use client";

import {
  ChevronDown,
  Download,
  Eye,
  FileJson,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, Tooltip, XAxis } from "recharts";
import { ErrorState } from "@/components/dashboard/forms-list";
import { Illustration } from "@/components/illustration";
import { Button } from "@/components/ui/button";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
} from "@/components/ui/chart";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/contexts/app";
import { useFormWorkspace } from "@/contexts/form-workspace";
import { isAnswerable } from "@/lib/form/respondent";
import {
  buildTrend,
  downloadFile,
  fileSafe,
  formatAnswer,
  type RangeKey,
  responsesToCsv,
} from "@/lib/form/responses-export";
import { formatDateTime, timeAgo } from "@/lib/format";
import {
  api,
  errorMessage,
  type FormResponse,
  type FormSettings,
} from "@/lib/services";
import type { ChoiceField, FormField } from "@/lib/types";

const PAGE_SIZE = 20;
const MAX_TABLE_COLUMNS = 3;

const chartConfig: ChartConfig = {
  responses: {
    label: "Responses",
    color: "#2563eb",
  },
};

function useResponses(formId: string) {
  const [responses, setResponses] = useState<FormResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      setResponses(await api.responses.list(formId));
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [formId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { responses, error, refresh, setResponses };
}

function ChoiceSummary({
  field,
  responses,
}: {
  field: ChoiceField;
  responses: FormResponse[];
}) {
  const counts = new Map<string, number>(
    field.options.map((option) => [option, 0]),
  );
  let answered = 0;
  for (const response of responses) {
    const value = response.answers[field.id];
    const picks = Array.isArray(value)
      ? value
      : typeof value === "string"
        ? [value]
        : [];
    if (picks.length) answered += 1;
    for (const pick of picks) counts.set(pick, (counts.get(pick) ?? 0) + 1);
  }
  const max = Math.max(1, ...counts.values());

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div>
        <p className="text-sm font-medium">{field.title}</p>
        <p className="text-xs text-muted-foreground">
          {answered} of {responses.length} answered
        </p>
      </div>
      <div className="space-y-2">
        {[...counts.entries()].map(([option, count]) => (
          <div key={option} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="truncate pr-2">{option}</span>
              <span className="text-muted-foreground">
                {count}
                {answered ? ` · ${Math.round((count / answered) * 100)}%` : ""}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[#2563eb]"
                style={{ width: `${(count / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResponseDetail({
  response,
  fields,
  onClose,
  onDelete,
}: {
  response: FormResponse | null;
  fields: FormField[];
  onClose: () => void;
  onDelete: (response: FormResponse) => Promise<void>;
}) {
  const [deleting, setDeleting] = useState(false);
  // Keep showing the last response while the sheet animates closed.
  const [shown, setShown] = useState<FormResponse | null>(response);
  if (response && response !== shown) setShown(response);
  return (
    <Sheet open={!!response} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-[440px] p-0 sm:max-w-[440px] h-full flex flex-col">
        <SheetHeader>
          <SheetTitle>Response</SheetTitle>
          <SheetDescription>
            {shown ? formatDateTime(shown.submittedAt) : ""}
            {shown?.durationSec
              ? ` · took ${Math.max(1, Math.round(shown.durationSec / 60))} min`
              : ""}
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1 px-4">
          <dl className="space-y-4 pb-4">
            {shown
              ? fields.map((field) => (
                  <div key={field.id} className="space-y-1">
                    <dt className="text-xs text-muted-foreground">
                      {field.title}
                    </dt>
                    <dd className="text-sm whitespace-pre-wrap break-words">
                      {formatAnswer(shown.answers[field.id])}
                    </dd>
                  </div>
                ))
              : null}
          </dl>
        </ScrollArea>
        <div className="border-t p-4">
          <Button
            variant="outline"
            className="w-full rounded-full text-destructive"
            disabled={deleting}
            onClick={async () => {
              if (!response) return;
              setDeleting(true);
              await onDelete(response);
              setDeleting(false);
            }}
          >
            {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Delete response
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function NotificationSettings({ formId }: { formId: string }) {
  const [settings, setSettings] = useState<FormSettings | null>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.settings.get(formId).then(
      (loaded) => {
        setSettings(loaded);
        setEmail(loaded.notificationEmail);
      },
      () => undefined,
    );
  }, [formId]);

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    setStatus(null);
    try {
      const next = await api.settings.save(formId, {
        ...settings,
        notificationEmail: email,
      });
      setSettings(next);
      setStatus(
        next.notificationEmail
          ? "Notifications updated"
          : "Notifications turned off",
      );
    } catch (err) {
      setStatus(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const enabled = !!settings?.notificationEmail;

  return (
    <Collapsible className="rounded-xl border bg-card px-5 py-3">
      <CollapsibleTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="h-auto w-full justify-between gap-3 whitespace-normal px-0 hover:bg-transparent"
        >
          <div className="min-w-0 space-y-1 text-left">
            <h3 className="text-base font-medium">Response Notifications</h3>
            <p className="text-sm text-muted-foreground">
              Send internal alerts whenever a new response is submitted.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs rounded-full border px-2 py-1 text-muted-foreground">
              {enabled ? "Enabled" : "Disabled"}
            </span>
            <ChevronDown size={16} className="text-muted-foreground" />
          </div>
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent className="space-y-4 pt-4">
        <div className="space-y-2">
          <Label htmlFor="response-notifications-email">
            Notification Email
          </Label>
          <Input
            id="response-notifications-email"
            type="email"
            placeholder="alerts@yourcompany.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Leave empty to turn notifications off. Emails are sent by the
            backend once it&apos;s connected.
          </p>
        </div>
        <div className="flex items-center justify-end gap-3">
          {status ? (
            <output className="text-xs text-muted-foreground">{status}</output>
          ) : null}
          <Button
            type="button"
            className="rounded-full !text-white"
            disabled={
              !settings || saving || email.trim() === settings.notificationEmail
            }
            onClick={save}
          >
            {saving ? <Loader2 className="animate-spin" /> : null}
            Update notifications
          </Button>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export default function ResponsesPage() {
  const { formId, meta } = useFormWorkspace();
  const formPages = useApp((s) => s.formPages);
  const { responses, error, refresh, setResponses } = useResponses(formId);
  const [selectedRange, setSelectedRange] = useState<RangeKey>("7d");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<FormResponse | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [webhookConfigured, setWebhookConfigured] = useState(false);

  useEffect(() => {
    api.settings.get(formId).then(
      (s) => setWebhookConfigured(!!s.webhookUrl),
      () => undefined,
    );
  }, [formId]);

  const fields = useMemo(
    () =>
      formPages.flatMap((page) =>
        page.elements.filter((el) => isAnswerable(el)),
      ),
    [formPages],
  );
  const choiceFields = fields.filter(
    (field): field is ChoiceField =>
      field.type === "radio" ||
      field.type === "checkbox" ||
      field.type === "select",
  );
  const tableFields = fields.slice(0, MAX_TABLE_COLUMNS);

  const filtered = useMemo(() => {
    if (!responses) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return responses;
    return responses.filter((response) =>
      Object.values(response.answers).some((value) =>
        formatAnswer(value).toLowerCase().includes(needle),
      ),
    );
  }, [responses, query]);

  const trend = useMemo(
    () => buildTrend(responses ?? [], selectedRange),
    [responses, selectedRange],
  );

  const stats = [
    {
      label: "Total Responses",
      value: responses ? String(responses.length) : "–",
    },
    {
      label: "Webhook Success Rate",
      value: webhookConfigured ? "Pending backend" : "Not set up",
    },
    {
      label: "Last Submission",
      value: responses?.[0] ? timeAgo(responses[0].submittedAt) : "-",
    },
  ];

  const baseName = `${fileSafe(meta?.title ?? "form")}-responses`;

  const exportCsv = () =>
    downloadFile(
      `${baseName}.csv`,
      responsesToCsv(responses ?? [], fields),
      "text/csv;charset=utf-8",
    );
  const exportJson = () =>
    downloadFile(
      `${baseName}.json`,
      JSON.stringify(responses ?? [], null, 2),
      "application/json",
    );

  const seed = async () => {
    setSeeding(true);
    try {
      await api.responses.seedSample(formId);
      await refresh();
    } finally {
      setSeeding(false);
    }
  };

  const deleteResponse = async (response: FormResponse) => {
    await api.responses.remove(formId, response.id);
    setResponses((prev) => prev?.filter((r) => r.id !== response.id) ?? prev);
    setSelected(null);
  };

  return (
    <div className="w-full max-w-[900px] mx-auto p-4 sm:p-6 min-h-full flex flex-1">
      <ScrollArea
        className="h-full w-full pr-2"
        // Radix sizes its content as a table, which lets wide children push
        // the page past a phone screen. Block layout keeps it to the width.
        viewportClassName="[&>div]:!block"
      >
        <div className="w-full max-w-[760px] mx-auto space-y-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-semibold tracking-tight">
                Responses
              </h2>
              <p className="text-sm text-muted-foreground">
                Track form submissions, notification channels, and delivery
                health.
              </p>
            </div>
            {responses && responses.length > 0 ? (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={exportCsv}
                >
                  <Download /> CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={exportJson}
                >
                  <FileJson /> JSON
                </Button>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border bg-card p-4">
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                {responses ? (
                  <p className="mt-2 text-2xl font-semibold">{stat.value}</p>
                ) : (
                  <Skeleton className="mt-3 h-7 w-16" />
                )}
              </div>
            ))}
          </div>

          {error ? <ErrorState message={error} onRetry={refresh} /> : null}

          <div className="rounded-xl  p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base font-medium">Response Trend</h3>
                <p className="text-sm text-muted-foreground">
                  Track submissions across 24 hours, 7 days, or 30 days.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-md border p-1">
                {(["24h", "7d", "30d"] as const).map((range) => (
                  <Button
                    key={range}
                    type="button"
                    size="sm"
                    variant={selectedRange === range ? "default" : "ghost"}
                    className="h-7 px-3 text-xs"
                    onClick={() => setSelectedRange(range)}
                  >
                    {range}
                  </Button>
                ))}
              </div>
            </div>

            {responses ? (
              <ChartContainer config={chartConfig} className="h-[250px] w-full">
                <LineChart
                  data={trend}
                  margin={{ left: 8, right: 8, top: 12, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={18}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="responses"
                    stroke="var(--color-responses)"
                    strokeWidth={3}
                    strokeOpacity={1}
                    connectNulls
                    dot={{
                      r: selectedRange === "30d" ? 0 : 4,
                      fill: "var(--color-responses)",
                      stroke: "var(--color-responses)",
                    }}
                    activeDot={{
                      r: 6,
                      fill: "var(--color-responses)",
                      stroke: "var(--color-responses)",
                    }}
                  />
                </LineChart>
              </ChartContainer>
            ) : (
              <Skeleton className="h-[250px] w-full" />
            )}
          </div>

          {responses && responses.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-[28px] bg-muted px-6 py-12 text-center">
              <div className="overflow-hidden rounded-xl">
                <Illustration name="step-share" className="w-[280px]" />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-semibold">No responses yet</p>
                <p className="text-sm text-muted-foreground">
                  {meta?.status === "published"
                    ? "Share your form's public link to start collecting answers."
                    : "Publish your form from the top bar to start collecting answers."}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full bg-card"
                onClick={seed}
                disabled={seeding || fields.length === 0}
              >
                {seeding ? <Loader2 className="animate-spin" /> : <Sparkles />}
                Add sample responses
              </Button>
            </div>
          ) : null}

          {responses && responses.length > 0 ? (
            <>
              {choiceFields.length > 0 ? (
                <div className="space-y-3">
                  <h3 className="text-base font-medium">Question summaries</h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {choiceFields.map((field) => (
                      <ChoiceSummary
                        key={field.id}
                        field={field}
                        responses={responses}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-medium">All responses</h3>
                  <div className="relative w-full max-w-[240px]">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setVisibleCount(PAGE_SIZE);
                      }}
                      placeholder="Search answers"
                      aria-label="Search answers"
                      className="h-8 pl-9 text-sm"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2 font-medium">Submitted</th>
                        {tableFields.map((field) => (
                          <th
                            key={field.id}
                            className="max-w-[160px] truncate px-4 py-2 font-medium"
                          >
                            {field.title}
                          </th>
                        ))}
                        <th className="px-4 py-2">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(0, visibleCount).map((response) => (
                        <tr
                          key={response.id}
                          className="border-t transition-colors hover:bg-muted/30"
                        >
                          <td
                            className="whitespace-nowrap px-4 py-2 text-muted-foreground"
                            title={formatDateTime(response.submittedAt)}
                          >
                            {timeAgo(response.submittedAt)}
                          </td>
                          {tableFields.map((field) => (
                            <td
                              key={field.id}
                              className="max-w-[160px] truncate px-4 py-2"
                            >
                              {formatAnswer(response.answers[field.id])}
                            </td>
                          ))}
                          <td className="px-4 py-2 text-right">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="View response"
                              onClick={() => setSelected(response)}
                            >
                              <Eye />
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {filtered.length === 0 ? (
                        <tr>
                          <td
                            colSpan={tableFields.length + 2}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No responses match “{query}”.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
                {filtered.length > visibleCount ? (
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                    >
                      Show more ({filtered.length - visibleCount} left)
                    </Button>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          <NotificationSettings formId={formId} />
        </div>
      </ScrollArea>
      <ResponseDetail
        response={selected}
        fields={fields}
        onClose={() => setSelected(null)}
        onDelete={deleteResponse}
      />
    </div>
  );
}
