"use client";

import {
  CircleDot,
  FileText,
  ImageIcon,
  type LucideIcon,
  Mail,
  Plus,
  Search,
  UserRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useNewForm } from "@/components/dashboard/new-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ELEMENT_ICON_BY_TYPE } from "@/lib/form/element-icons";
import { formatBytes, plural } from "@/lib/format";
import { api, type SearchResults } from "@/lib/services";
import { cn } from "@/lib/utils";

interface Hit {
  id: string;
  group: string;
  Icon: LucideIcon;
  title: string;
  hint: string;
  go: () => void;
}

const icons = ELEMENT_ICON_BY_TYPE as Partial<Record<string, LucideIcon>>;

function toHits(
  results: SearchResults,
  open: (href: string) => void,
): Omit<Hit, "id">[] {
  return [
    ...results.forms.map((form) => ({
      group: "Forms",
      Icon: FileText,
      title: form.title,
      hint: `${form.status === "published" ? "Live" : "Draft"} · ${plural(form.responseCount, "response")}`,
      go: () => open(`/dashboard/${form.id}/editor`),
    })),
    ...results.questions.map((question) => ({
      group: "Questions",
      Icon:
        question.type === "email" ? Mail : (icons[question.type] ?? CircleDot),
      title: question.title,
      hint: `in ${question.formTitle}`,
      go: () =>
        open(`/dashboard/${question.formId}/editor?question=${question.id}`),
    })),
    ...results.assets.map((asset) => ({
      group: "Assets",
      Icon: ImageIcon,
      title: asset.name,
      hint: asset.size ? formatBytes(asset.size) : "Link",
      go: () => open("/dashboard/assets"),
    })),
    ...results.people.map((person) => ({
      group: "People",
      Icon: UserRound,
      title: person.name,
      hint: person.email,
      go: () => open("/dashboard/people"),
    })),
  ];
}

/** Search everything (Ctrl or Cmd + K). A full screen on phones. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const newForm = useNewForm();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{
    query: string;
    results: SearchResults;
  }>();
  const [active, setActive] = useState(0);
  const activeRef = useRef<HTMLButtonElement>(null);
  const text = query.trim();

  useEffect(() => {
    if (open) return;
    setQuery("");
    setFound(undefined);
  }, [open]);

  useEffect(() => {
    if (!text) {
      setFound(undefined);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api.search.query(text).then(
        (results) => {
          if (cancelled) return;
          setFound({ query: text, results });
          setActive(0);
        },
        () => undefined,
      );
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [text]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  const create = () => {
    onOpenChange(false);
    newForm.start("blank", text);
  };

  const matches = found ? toHits(found.results, go) : [];
  const hits: Hit[] = (
    matches.length
      ? [
          ...matches,
          {
            group: "Do",
            Icon: Plus,
            title: `New form called “${text}”`,
            hint: "",
            go: create,
          },
        ]
      : []
  ).map((hit, index) => ({ ...hit, id: `${listId}-${index}` }));

  useEffect(() => {
    if (active >= 0) activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!hits.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + hits.length) % hits.length);
    }
    if (event.key === "Enter") {
      event.preventDefault();
      hits[active]?.go();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="flex flex-col gap-0 overflow-hidden p-0 max-sm:inset-0 max-sm:max-h-none max-sm:rounded-none max-sm:p-0 max-sm:before:hidden sm:top-[120px] sm:max-h-[min(640px,calc(100dvh-160px))] sm:max-w-[620px] sm:translate-y-0 sm:overflow-hidden sm:p-0 [&>button:last-child]:hidden"
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="flex shrink-0 items-center gap-2 max-sm:px-4 max-sm:py-3 sm:border-b">
          <div className="flex h-11 min-w-0 flex-1 items-center gap-3 max-sm:rounded-xl max-sm:bg-muted max-sm:px-3.5 sm:h-[60px] sm:px-5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              role="combobox"
              aria-expanded={hits.length > 0}
              aria-controls={listId}
              aria-activedescendant={hits[active]?.id}
              aria-label="Search forms, questions, assets and people"
              placeholder="Search everything"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onKeyDown}
              className="h-full min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-subtle max-sm:text-base"
            />
            <kbd className="rounded-md bg-muted px-1.5 font-mono text-[11px] leading-5 text-muted-foreground max-sm:hidden">
              Esc
            </kbd>
          </div>
          <Button
            variant="ghost"
            className="h-11 sm:hidden"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </div>
        <div
          id={listId}
          role="listbox"
          aria-label="Results"
          className="min-h-0 overflow-y-auto p-2 empty:hidden max-sm:flex-1 max-sm:px-3"
        >
          {hits.map((hit, index) => {
            const on = index === active;
            return (
              <div key={hit.id} role="presentation">
                {hit.group === hits[index - 1]?.group ? null : (
                  <p className="px-3 pt-2.5 pb-1.5 text-xs font-medium text-muted-foreground">
                    {hit.group}
                  </p>
                )}
                <button
                  ref={on ? activeRef : undefined}
                  id={hit.id}
                  type="button"
                  role="option"
                  aria-selected={on}
                  tabIndex={-1}
                  onClick={hit.go}
                  onMouseMove={() => setActive(index)}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-2.5 rounded-[9px] px-3 text-left text-sm outline-none max-sm:min-h-[60px] max-sm:gap-3.5 max-sm:px-1",
                    on && "sm:bg-muted sm:font-semibold",
                  )}
                >
                  <span className="shrink-0 max-sm:grid max-sm:size-10 max-sm:place-items-center max-sm:rounded-xl max-sm:bg-muted">
                    <hit.Icon className="size-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 gap-2.5 max-sm:flex-col max-sm:gap-0.5">
                    <span className="truncate max-sm:text-[15px] max-sm:font-semibold">
                      {hit.title}
                    </span>
                    {hit.hint ? (
                      <span className="shrink-0 text-[13px] font-normal text-muted-foreground">
                        {hit.hint}
                      </span>
                    ) : null}
                  </span>
                  {on ? (
                    <kbd className="rounded-md bg-surface-2 px-1.5 font-mono text-[11px] leading-5 text-muted-foreground max-sm:hidden">
                      ↵
                    </kbd>
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>
        {found && !matches.length ? (
          <EmptyState
            illustration="empty-search"
            title={`Nothing called “${found.query}”`}
            className="px-6 pt-6 pb-9"
            size="sm"
            actions={
              <Button variant="outline" onClick={create}>
                <Plus /> New form called “{found.query}”
              </Button>
            }
          >
            Search looks through forms, questions, assets and people.
          </EmptyState>
        ) : null}
        {!text ? (
          <p className="px-5 py-6 text-center text-sm text-muted-foreground">
            Find a form, a question, a file or a person.
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
