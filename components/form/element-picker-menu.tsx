"use client";

import { Search } from "lucide-react";
import { Fragment, useState } from "react";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { filterElementGroups } from "@/lib/form/element-groups";
import { ELEMENT_ICON_BY_TYPE } from "@/lib/form/element-icons";
import type { AddableFieldType } from "@/lib/form/factories";
import { cn } from "@/lib/utils";

/**
 * Searchable "add element" list for use inside a `DropdownMenuContent`.
 * The search query resets automatically because the content unmounts on close.
 */
export function ElementPickerMenu({
  onPick,
  listClassName = "h-[260px]",
}: {
  onPick: (type: AddableFieldType) => void;
  listClassName?: string;
}) {
  const [query, setQuery] = useState("");
  const groups = filterElementGroups(query);

  return (
    <>
      <div className="px-1 pb-2">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          // Keep typed characters in the search box instead of triggering the
          // menu's typeahead; arrows and Escape still reach the menu.
          onKeyDown={(event) => {
            if (event.key.length === 1) event.stopPropagation();
          }}
          placeholder="Search elements..."
          aria-label="Search add element list"
        />
      </div>
      <ScrollArea className={cn(listClassName)}>
        {groups.length > 0 ? (
          groups.map((group, idx) => (
            <Fragment key={group.label}>
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  {group.label}
                </DropdownMenuLabel>
                {group.items.map((item) => {
                  const Icon = ELEMENT_ICON_BY_TYPE[item.value];
                  return (
                    <DropdownMenuItem
                      key={item.value}
                      className="cursor-pointer"
                      onClick={() => onPick(item.value)}
                    >
                      <span className="mr-2 inline-flex items-center text-muted-foreground">
                        <Icon size={14} />
                      </span>
                      {item.label}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuGroup>
              {idx < groups.length - 1 && <DropdownMenuSeparator />}
            </Fragment>
          ))
        ) : (
          <p className="px-2 py-3 text-sm text-muted-foreground">
            No elements found for "{query}".
          </p>
        )}
      </ScrollArea>
    </>
  );
}

/**
 * Tile grid version of the element list, for the phone "Add element" bottom
 * sheet: a search box, then each group as a three-column grid of big tiles.
 */
export function ElementPickerGrid({
  onPick,
}: {
  onPick: (type: AddableFieldType) => void;
}) {
  const [query, setQuery] = useState("");
  const groups = filterElementGroups(query);

  return (
    <div className="flex flex-col gap-4 pb-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search field types"
          aria-label="Search field types"
          className="h-11 rounded-xl border-0 bg-muted pl-10 text-base shadow-none"
        />
      </div>
      {groups.length > 0 ? (
        groups.map((group) => (
          <section key={group.label} aria-label={group.label}>
            <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              {group.label}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {group.items.map((item) => {
                const Icon = ELEMENT_ICON_BY_TYPE[item.value];
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onPick(item.value)}
                    className="flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-xl bg-muted px-1.5 py-3 text-center text-[13px] outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Icon size={18} aria-hidden />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <p className="py-3 text-sm text-muted-foreground">
          No field types match "{query}".
        </p>
      )}
    </div>
  );
}
