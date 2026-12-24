"use client";

import { ArrowLeft, ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentType } from "react";
import { ConnectionsSection } from "@/components/account/connections-section";
import { PlanSection } from "@/components/account/plan-section";
import { PreferencesSection } from "@/components/account/preferences-section";
import { ProfileSection } from "@/components/account/profile-section";
import {
  ACCOUNT_SECTION_IDS,
  ACCOUNT_SECTIONS,
  type AccountSection,
} from "@/components/account/sections";
import { SecuritySection } from "@/components/account/security-section";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";

const CONTENT: Record<AccountSection, ComponentType> = {
  profile: ProfileSection,
  preferences: PreferencesSection,
  connections: ConnectionsSection,
  plan: PlanSection,
  security: SecuritySection,
};

/**
 * Account settings. Desktop shows the sections beside the current one;
 * phones start on a list (no `section`) and open each on its own page.
 */
export function AccountScreen({ section }: { section?: AccountSection }) {
  const { user, signOut } = useAuth();
  const router = useRouter();
  if (!user) return null;

  const current = section ?? "profile";
  const Content = CONTENT[current];
  const leave = async () => {
    await signOut();
    router.replace("/auth/login");
  };

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:hidden">
        <Button variant="ghost" size="icon" aria-label="Back" asChild>
          <Link href={section ? "/dashboard/account" : "/dashboard"}>
            <ArrowLeft />
          </Link>
        </Button>
        <p className="text-[15px] font-semibold">
          {section ? ACCOUNT_SECTIONS[section].label : "Account"}
        </p>
      </header>

      {section ? null : (
        <div className="px-4 py-5 sm:hidden">
          <div className="flex items-center gap-3.5 px-1 pb-4">
            <PersonAvatar
              name={user.name}
              src={user.avatarUrl}
              you
              className="size-14 text-[19px]"
            />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{user.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
          <nav aria-label="Account">
            {ACCOUNT_SECTION_IDS.map((id) => {
              const { label, hint, Icon } = ACCOUNT_SECTIONS[id];
              return (
                <Link
                  key={id}
                  href={`/dashboard/account/${id}`}
                  className="flex min-h-[66px] items-center gap-3.5 rounded-xl px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">
                      {label}
                    </span>
                    <span className="block text-[13px] text-muted-foreground">
                      {hint}
                    </span>
                  </span>
                  <ChevronRight className="size-3.5 text-subtle" />
                </Link>
              );
            })}
          </nav>
          <hr className="my-2.5" />
          <button
            type="button"
            onClick={() => void leave()}
            className="flex min-h-[60px] w-full items-center gap-3.5 rounded-xl px-1 text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-muted">
              <LogOut className="size-4" />
            </span>
            Sign out
          </button>
        </div>
      )}

      <div
        className={cn(
          "mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-x-12 px-4 py-5 sm:flex-initial sm:px-8 sm:py-10 md:flex-row",
          !section && "max-sm:hidden",
        )}
      >
        <aside className="max-sm:hidden md:w-[220px] md:shrink-0">
          <h1 className="px-3 pb-4 text-[26px] font-semibold tracking-[-0.025em]">
            Account
          </h1>
          <nav
            aria-label="Account"
            className="flex flex-col gap-0.5 max-md:mb-6 max-md:flex-row max-md:flex-wrap"
          >
            {ACCOUNT_SECTION_IDS.map((id) => {
              const { label, Icon } = ACCOUNT_SECTIONS[id];
              const on = id === current;
              return (
                <Link
                  key={id}
                  href={`/dashboard/account/${id}`}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-[34px] items-center gap-2.5 rounded-[9px] px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    on
                      ? "bg-muted font-semibold"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </Link>
              );
            })}
            <hr className="my-3 max-md:hidden" />
            <button
              type="button"
              onClick={() => void leave()}
              className="flex h-[34px] items-center gap-2.5 rounded-[9px] px-3 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <LogOut className="size-4" />
              Sign out
            </button>
          </nav>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
          <Content />
        </div>
      </div>
    </>
  );
}
