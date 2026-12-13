"use client";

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
