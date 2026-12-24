"use client";

import {
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  ListChecks,
  type LucideIcon,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import { GoogleGlyph } from "@/components/brand/google-glyph";
import { FormActionsProvider } from "@/components/dashboard/form-actions";
import {
  FormCard,
  FormRow,
  FormsSkeleton,
  FormTable,
} from "@/components/dashboard/form-items";
import {
  NewFormButton,
  NewFormFab,
  useNewForm,
} from "@/components/dashboard/new-form";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeading, WorkspacePage } from "@/components/workspace/page";
import { useAuth } from "@/contexts/auth";
import { useLoad } from "@/hooks/use-load";
import { useStoredChoice } from "@/hooks/use-stored-choice";
import { api, type FormSummary } from "@/lib/services";

type Filter = "all" | "published" | "draft";
type Sort = "edited" | "name" | "responses" | "newest";

const VIEWS = ["grid", "list"] as const;
const SORTS: Record<
  Sort,
  { label: string; compare: (a: FormSummary, b: FormSummary) => number }
> = {
  edited: {
    label: "Last edited",
    compare: (a, b) => b.updatedAt - a.updatedAt,
  },
  name: {
    label: "Name, A to Z",
    compare: (a, b) => a.title.localeCompare(b.title),
  },
  responses: {
    label: "Most responses",
    compare: (a, b) => b.responseCount - a.responseCount,
  },
  newest: {
    label: "Newest first",
    compare: (a, b) => b.createdAt - a.createdAt,
  },
};
const SORT_IDS = Object.keys(SORTS) as Sort[];

const loadDashboard = async () => {
  const [forms, stats, credits] = await Promise.all([
    api.forms.list(),
    api.forms.stats(),
    api.ai.getCredits(),
  ]);
  return { forms, stats, credits };
};

type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;

export default function DashboardPage() {
  const { user } = useAuth();
  const newForm = useNewForm();
  const { data, error, reload } = useLoad(loadDashboard);
  const onChanged = useCallback(() => void reload(), [reload]);
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "";
  const firstRun = data?.forms.length === 0;

  return (
    <FormActionsProvider onChanged={onChanged}>
      <WorkspacePage>
        <PageHeading
          title={
            firstRun ? `Welcome, ${firstName}` : `Welcome back, ${firstName}`
          }
          actions={
            <div className="flex gap-2 max-sm:hidden">
              {firstRun ? null : (
                <Button
                  variant="outline"
                  disabled={!!newForm.busy}
                  onClick={() => newForm.start("plan")}
                >
                  Plan with AI
                </Button>
              )}
              <NewFormButton />
            </div>
          }
        >
          Build, publish and track your forms and surveys.
        </PageHeading>
        {error && !data ? (
          <EmptyState
            panel
            className="max-sm:my-auto sm:mt-8"
            illustration="error-broken"
            title="We couldn’t load your forms"
            actions={
              <>
                <Button onClick={() => void reload()}>
                  <RefreshCw /> Try again
                </Button>
                <Button variant="outline" asChild className="max-sm:hidden">
                  <Link href="/docs">Get help</Link>
                </Button>
              </>
            }
          >
            They’re safe. This is a problem on our side, and trying again
            usually fixes it.
          </EmptyState>
        ) : firstRun ? (
          <FirstRun />
        ) : (
          <>
            <Stats data={data} />
            <Forms forms={data?.forms ?? null} />
            <NewFormFab />
          </>
        )}
      </WorkspacePage>
    </FormActionsProvider>
  );
}

function Stats({ data }: { data: Dashboard | null }) {
  const rate = data?.stats.completionRate;
  const items: Array<{ label: string; value: ReactNode; desktop?: boolean }> = [
    { label: "Live forms", value: data?.stats.liveForms },
    {
      label: "Responses this week",
      value: data?.stats.responsesThisWeek.toLocaleString("en"),
    },
    {
      label: "Completion rate",
      value: rate == null ? "–" : `${Math.round(rate * 100)}%`,
      desktop: true,
    },
    { label: "AI credits left", value: data?.credits, desktop: true },
  ];
  return (
    <dl className="mt-3 grid grid-cols-2 gap-2 sm:mt-8 sm:gap-0 lg:grid-cols-4">
      {items.map(({ label, value, desktop }, index) => (
        <div
          key={label}
          className={`max-sm:rounded-[14px] max-sm:bg-muted max-sm:p-3.5 sm:px-6 sm:py-0.5 ${desktop ? "max-lg:hidden" : ""} ${
            index === 0 ? "max-sm:order-1 sm:pl-0" : "sm:border-l"
          }`}
        >
          <dt className="text-[13px] text-muted-foreground max-sm:text-xs">
            {label}
          </dt>
          <dd className="mt-1.5 text-[26px] leading-tight font-semibold tracking-[-0.02em] tabular-nums max-sm:mt-1 max-sm:text-[22px]">
            {data ? value : <Skeleton className="mt-1 h-6 w-14" />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Forms({ forms }: { forms: FormSummary[] | null }) {
  const newForm = useNewForm();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useStoredChoice("forms-sort", SORT_IDS, "edited");
  const [view, setView] = useStoredChoice("forms", VIEWS, "grid");
  const text = query.trim();

  const counts = useMemo(() => {
    const live = forms?.filter((form) => form.status === "published").length;
    return forms && live !== undefined
      ? { all: forms.length, published: live, draft: forms.length - live }
      : undefined;
  }, [forms]);

  const shown = useMemo(() => {
    const needle = text.toLowerCase();
    return (forms ?? [])
      .filter(
        (form) =>
          (filter === "all" || form.status === filter) &&
          form.title.toLowerCase().includes(needle),
      )
      .sort(SORTS[sort].compare);
  }, [forms, filter, text, sort]);

  const label = (name: string, short = name) => (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="max-sm:hidden">{name}</span>
    </>
  );

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:mt-9">
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            {
              value: "all",
              label: label("All forms", "All"),
              count: counts?.all,
            },
            { value: "published", label: "Live", count: counts?.published },
            { value: "draft", label: "Drafts", count: counts?.draft },
          ]}
        />
        <div className="flex items-center gap-2 max-sm:hidden">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search forms"
            className="w-[260px] max-lg:w-48"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" className="px-3 text-[13px]">
                {SORTS[sort].label} <ChevronDown className="size-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[190px]">
              {SORT_IDS.map((id) => (
                <DropdownMenuItem key={id} onSelect={() => setSort(id)}>
                  <Check className={id === sort ? "" : "opacity-0"} />
                  <span className={id === sort ? "font-semibold" : ""}>
                    {SORTS[id].label}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "grid", label: <LayoutGrid />, ariaLabel: "Grid" },
              { value: "list", label: <List />, ariaLabel: "List" },
            ]}
          />
        </div>
      </div>
      <div className="mt-3 sm:mt-5">
        {!forms ? (
          <FormsSkeleton />
        ) : shown.length ? (
          <>
            <div className="flex flex-col gap-3 sm:hidden">
              {shown.map((form) => (
                <FormRow key={form.id} form={form} />
              ))}
            </div>
            <div className="max-sm:hidden">
              {view === "list" ? (
                <FormTable forms={shown} />
              ) : (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                  {shown.map((form) => (
                    <FormCard key={form.id} form={form} />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : text ? (
          <EmptyState
            panel
            illustration="empty-search"
            title={`No forms match “${text}”`}
            actions={
              <>
                <Button variant="outline" onClick={() => setQuery("")}>
                  Clear search
                </Button>
                <Button onClick={() => newForm.start("blank", text)}>
                  <Plus /> Create “{text}”
                </Button>
              </>
            }
          >
            Check the spelling, or start a new form with that name.
          </EmptyState>
        ) : filter === "draft" ? (
          <EmptyState
            panel
            illustration="empty-draft"
            title="No drafts"
            actions={<NewFormButton />}
          >
            Everything you’ve made is live. New forms start here until you
            publish them.
          </EmptyState>
        ) : (
          <EmptyState
            panel
            illustration="empty-draft"
            title="Nothing live yet"
            actions={
              <Button variant="outline" onClick={() => setFilter("draft")}>
                See drafts
              </Button>
            }
          >
            Forms show up here once you publish them.
          </EmptyState>
        )}
      </div>
    </>
  );
}

function FirstRun() {
  const { busy, start, openSheet } = useNewForm();
  const cards: Array<{
    id: "sample" | "import";
    title: string;
    hint: string;
    Icon?: LucideIcon;
  }> = [
    {
      id: "sample",
      title: "Sample survey",
      hint: "Three pages to pick apart",
      Icon: ListChecks,
    },
    {
      id: "import",
      title: "Import a Google Form",
      hint: "Review before adding",
    },
  ];
  return (
    <div className="max-sm:my-auto sm:mt-8 sm:rounded-[28px] sm:bg-muted">
      <EmptyState
        className="sm:px-6 sm:pt-14 sm:pb-10"
        illustration="empty-page"
        title="Make your first form"
        actions={
          <div className="flex gap-2 max-sm:w-[280px] max-sm:flex-col max-sm:[&>button]:h-12">
            <Button disabled={!!busy} onClick={() => start("plan")}>
              <Sparkles /> Plan with AI
            </Button>
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => start("blank")}
              className="max-sm:hidden"
            >
              Start blank
            </Button>
            <Button variant="outline" onClick={openSheet} className="sm:hidden">
              Other ways to start
            </Button>
          </div>
        }
      >
        Describe it to the AI planner, start from a sample, or bring a form you
        already have in Google Forms.
      </EmptyState>
      <div className="mx-auto grid max-w-[668px] grid-cols-2 gap-3 px-6 pb-12 max-sm:hidden">
        {cards.map(({ id, title, hint, Icon }) => (
          <button
            key={id}
            type="button"
            disabled={!!busy}
            onClick={() => start(id)}
            className="flex items-center gap-3 rounded-[18px] border bg-card p-4 text-left text-sm outline-none hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-45"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-muted">
              {Icon ? <Icon className="size-4" /> : <GoogleGlyph />}
            </span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="block text-[13px] text-muted-foreground">
                {hint}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
