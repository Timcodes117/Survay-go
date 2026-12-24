"use client";

import Link from "next/link";
import { useCallback } from "react";
import {
  FormActionsButton,
  FormActionsProvider,
} from "@/components/dashboard/form-actions";
import { FormRow, FormsSkeleton } from "@/components/dashboard/form-items";
import { FormSwatch } from "@/components/dashboard/form-thumb";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import { StatusChip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { DataTable, Td, Th } from "@/components/ui/table";
import {
  LoadError,
  PageHeading,
  TableSkeleton,
  WorkspacePage,
} from "@/components/workspace/page";
import { useAuth } from "@/contexts/auth";
import { useLoad } from "@/hooks/use-load";
import { timeAgo } from "@/lib/format";
import { api, type FormSummary } from "@/lib/services";

const MAX_RECENT = 20;

const lastUsed = (form: FormSummary) =>
  Math.max(form.openedAt ?? 0, form.updatedAt);

const loadRecents = async () =>
  (await api.forms.list())
    .sort((a, b) => lastUsed(b) - lastUsed(a))
    .slice(0, MAX_RECENT);

export default function RecentsPage() {
  const { user } = useAuth();
  const { data: forms, error, reload } = useLoad(loadRecents);
  const onChanged = useCallback(() => void reload(), [reload]);
  const today = new Date().toDateString();
  const isToday = (form: FormSummary) =>
    new Date(lastUsed(form)).toDateString() === today;
  const groups = [
    { label: "Today", forms: forms?.filter(isToday) ?? [] },
    { label: "Earlier", forms: forms?.filter((f) => !isToday(f)) ?? [] },
  ].filter((group) => group.forms.length);

  return (
    <FormActionsProvider onChanged={onChanged}>
      <WorkspacePage>
        <PageHeading title="Recents">
          Forms you opened or edited lately.
        </PageHeading>
        <div className="mt-4 flex flex-1 flex-col sm:mt-7">
          {error && !forms ? (
            <LoadError what="your recent forms" onRetry={reload} />
          ) : !forms ? (
            <>
              <div className="max-sm:hidden">
                <TableSkeleton />
              </div>
              <div className="sm:hidden">
                <FormsSkeleton />
              </div>
            </>
          ) : !forms.length ? (
            <EmptyState
              panel
              className="max-sm:my-auto"
              illustration="empty-recents"
              title="No recent forms"
              actions={
                <Button variant="outline" asChild>
                  <Link href="/dashboard">See all forms</Link>
                </Button>
              }
            >
              Forms you open or edit show up here, newest first.
            </EmptyState>
          ) : (
            <>
              <div className="sm:hidden">
                {groups.map((group) => (
                  <section key={group.label} className="mb-5">
                    <h2 className="mb-2 text-xs font-medium text-muted-foreground">
                      {group.label}
                    </h2>
                    <div className="flex flex-col gap-3">
                      {group.forms.map((form) => (
                        <FormRow
                          key={form.id}
                          form={form}
                          note={
                            (form.openedAt ?? 0) > form.updatedAt
                              ? `Opened ${timeAgo(lastUsed(form))}`
                              : `Edited ${timeAgo(form.updatedAt)}`
                          }
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
              <div className="max-sm:hidden">
                <DataTable>
                  <thead>
                    <tr>
                      <Th>Name</Th>
                      <Th>Status</Th>
                      <Th>Responses</Th>
                      <Th>Last opened</Th>
                      <Th>Owner</Th>
                      <Th>
                        <span className="sr-only">Actions</span>
                      </Th>
                    </tr>
                  </thead>
                  <tbody>
                    {forms.map((form) => (
                      <tr key={form.id} className="hover:bg-muted">
                        <Td className="max-w-80">
                          <Link
                            href={`/dashboard/${form.id}/editor`}
                            className="flex items-center gap-3 rounded font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                          >
                            <FormSwatch id={form.id} />
                            <span className="truncate">{form.title}</span>
                          </Link>
                        </Td>
                        <Td>
                          <StatusChip status={form.status} />
                        </Td>
                        <Td>
                          {form.responseCount
                            ? form.responseCount.toLocaleString("en")
                            : "None yet"}
                        </Td>
                        <Td className="text-muted-foreground">
                          {timeAgo(lastUsed(form))}
                        </Td>
                        <Td>
                          {user ? (
                            <PersonAvatar
                              name={user.name}
                              src={user.avatarUrl}
                              you
                              className="size-[26px] text-[10px]"
                            />
                          ) : null}
                        </Td>
                        <Td className="text-right">
                          <FormActionsButton form={form} />
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </div>
            </>
          )}
        </div>
      </WorkspacePage>
    </FormActionsProvider>
  );
}
