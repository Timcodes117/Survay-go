"use client";

import { LogOut, User2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type React from "react";
import { ThemeToggleButtons } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Forms" },
  { href: "/dashboard/recents", label: "Recents" },
  { href: "/dashboard/assets", label: "Assets" },
  { href: "/dashboard/people", label: "People" },
];

function UserMenu() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Account menu"
      >
        <Avatar className="h-8 w-8 rounded-lg">
          <AvatarFallback className="rounded-lg">
            {user.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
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
          <LogOut /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function WorkspaceNav({
  pathname,
  className,
}: {
  pathname: string;
  className?: string;
}) {
  return (
    <nav
      aria-label="Workspace"
      className={cn("items-center gap-1 flex", className)}
    >
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname === item.href ? "page" : undefined}
          className={cn(
            "shrink-0 rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-muted",
            pathname === item.href
              ? "bg-muted font-semibold text-foreground"
              : "text-muted-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Shell for the workspace pages (forms list, recents, account…). */
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 shrink-0 border-b bg-background/80 backdrop-blur">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="text-2xl !font-[TurretRoad]">
              Survay Go
            </Link>
            <WorkspaceNav pathname={pathname} className="hidden md:flex" />
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggleButtons />
            <div className="h-4 w-px bg-border" />
            <UserMenu />
          </div>
        </div>
        <WorkspaceNav
          pathname={pathname}
          className="-mt-1 overflow-x-auto px-3 pb-2 md:hidden"
        />
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
