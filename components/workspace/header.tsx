"use client";

import { LogOut, Search, User2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wordmark } from "@/components/brand/wordmark";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationsButton } from "@/components/workspace/notifications";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Forms" },
  { href: "/dashboard/recents", label: "Recents" },
  { href: "/dashboard/assets", label: "Assets" },
  { href: "/dashboard/people", label: "People" },
];

function AccountMenu() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="ml-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label="Account menu"
      >
        <PersonAvatar name={user.name} src={user.avatarUrl} you />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="px-3 font-normal">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-[13px] text-muted-foreground">
            {user.email}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/account">
            <User2 /> Account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={async () => {
            await signOut();
            router.replace("/auth/login");
          }}
        >
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Nav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Workspace" className={cn("flex", className)}>
      {NAV.map(({ href, label }) => {
        const on = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex h-[34px] items-center rounded-[9px] px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              on
                ? "bg-muted font-semibold text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function WorkspaceHeader({ onSearch }: { onSearch: () => void }) {
  // Account pages bring their own bar with a back button on phones.
  const inAccount = usePathname().startsWith("/dashboard/account");
  return (
    <header
      className={cn(
        "shrink-0 border-b bg-background",
        inAccount && "max-sm:hidden",
      )}
    >
      <div className="flex h-14 items-center gap-6 px-4 sm:h-16 sm:px-6">
        <Link
          href="/dashboard"
          aria-label="Survay Go, all forms"
          className="rounded outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Wordmark className="max-sm:text-xl" />
        </Link>
        <Nav className="gap-0.5 max-sm:hidden" />
        <span className="flex-1" />
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Search"
            aria-keyshortcuts="Meta+K Control+K"
            onClick={onSearch}
          >
            <Search />
          </Button>
          <NotificationsButton />
          <AccountMenu />
        </div>
      </div>
      <Nav className="gap-1 px-3 pb-2.5 sm:hidden" />
    </header>
  );
}
