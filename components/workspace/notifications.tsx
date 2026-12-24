"use client";

import { ArrowLeft, Bell, CircleAlert, Inbox } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useLoad } from "@/hooks/use-load";
import { useIsMobile } from "@/hooks/use-mobile";
import { timeAgo } from "@/lib/format";
import { type AppNotification, api } from "@/lib/services";
import { cn } from "@/lib/utils";

function Icon({ item }: { item: AppNotification }) {
  if (item.kind === "comment" || item.kind === "invite") {
    return <PersonAvatar name={item.lead} className="size-9" />;
  }
  const failed = item.kind === "webhook";
  const Glyph = failed ? CircleAlert : Inbox;
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-[10px]",
        failed
          ? "bg-destructive-soft text-destructive"
          : item.read
            ? "bg-muted text-foreground"
            : "bg-card text-primary-text",
      )}
    >
      <Glyph className="size-4" />
    </span>
  );
}

function List({
  items,
  onOpen,
}: {
  items: AppNotification[];
  onOpen: () => void;
}) {
  if (!items.length) {
    return (
      <EmptyState
        illustration="empty-notifications"
        title="You’re all caught up"
        size="sm"
        className="px-6 pt-4 pb-8 max-sm:my-auto"
      >
        New responses, comments and delivery problems show up here.
      </EmptyState>
    );
  }
  return (
    <ul className="flex max-h-[min(480px,70vh)] flex-col gap-0.5 overflow-y-auto max-sm:max-h-none max-sm:gap-1">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={item.href}
            onClick={onOpen}
            className={cn(
              "flex gap-3 rounded-xl p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              item.read ? "hover:bg-muted" : "bg-primary-soft",
            )}
          >
            <Icon item={item} />
            <span className="min-w-0 flex-1 text-sm leading-[1.45]">
              <b className="font-semibold">{item.lead}</b> {item.text}
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {timeAgo(item.createdAt)}
              </span>
            </span>
            {item.read ? null : (
              <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary">
                <span className="sr-only">Unread</span>
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The bell. A popover on desktop, a full page on phones. */
export function NotificationsButton() {
  const isPhone = useIsMobile();
  const [open, setOpen] = useState(false);
  const { data, setData, reload } = useLoad(api.notifications.list);
  const items = data ?? [];
  const unread = items.some((item) => !item.read);

  useEffect(() => {
    if (open) void reload();
  }, [open, reload]);

  const markAllRead = async () => {
    setData(items.map((item) => ({ ...item, read: true })));
    await api.notifications.markAllRead().catch(() => reload());
  };

  const trigger = (
    <Button
      variant={open ? "secondary" : "ghost"}
      size="icon"
      aria-label={unread ? "Notifications, some unread" : "Notifications"}
      className="relative"
      onClick={isPhone ? () => setOpen(true) : undefined}
    >
      <Bell />
      {unread ? (
        <span className="absolute top-2 right-2 size-[7px] rounded-full bg-primary" />
      ) : null}
    </Button>
  );
  const markButton = unread ? (
    <Button variant="ghost" size="sm" onClick={() => void markAllRead()}>
      Mark all read
    </Button>
  ) : null;

  if (isPhone) {
    return (
      <>
        {trigger}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent
            aria-describedby={undefined}
            className="flex flex-col gap-0 p-0 max-sm:inset-0 max-sm:max-h-none max-sm:rounded-none max-sm:p-0 max-sm:before:hidden"
          >
            <div className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Back"
                onClick={() => setOpen(false)}
              >
                <ArrowLeft />
              </Button>
              <DialogTitle className="flex-1 text-[15px] max-sm:text-[15px] max-sm:tracking-normal">
                Notifications
              </DialogTitle>
              {markButton}
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-2.5">
              <List items={items} onOpen={() => setOpen(false)} />
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Notifications"
        className="w-[380px] rounded-[18px] p-2"
      >
        <div className="flex min-h-[46px] items-center justify-between px-3 py-2">
          <h2 className="text-[15px] font-semibold">Notifications</h2>
          {markButton}
        </div>
        <List items={items} onOpen={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
