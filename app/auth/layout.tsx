import Link from "next/link";
import type React from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { OptionMark } from "@/components/ui/option-row";
import { cn } from "@/lib/utils";

const CHOICES = ["Morning keynote", "Hands-on lab", "Research panel"];

/** A taste of the product: one question of a form, as respondents see it. */
function SampleQuestion() {
  return (
    <div className="w-full max-w-[440px] rounded-3xl bg-card p-9 shadow-[0_40px_80px_-30px_rgba(10,10,15,.28)] dark:border">
      <div className="flex gap-1.5">
        <span className="h-1 flex-1 rounded-full bg-foreground" />
        <span className="h-1 flex-1 rounded-full bg-foreground" />
        <span className="h-1 flex-1 rounded-full bg-surface-2" />
      </div>
      <p className="mt-9 text-[26px] font-semibold tracking-[-0.025em]">
        What did you enjoy most?
      </p>
      <p className="mt-1.5 text-[15px] text-muted-foreground">
        Workshop feedback
      </p>
      <div className="mt-6 flex flex-col gap-2">
        {CHOICES.map((choice, index) => {
          const on = index === 1;
          return (
            <span
              key={choice}
              className={cn(
                "flex h-12 items-center gap-3 rounded-xl px-4 text-[15px]",
                on
                  ? "bg-primary-soft font-semibold inset-ring-[1.5px] inset-ring-primary"
                  : "bg-muted",
              )}
            >
              <OptionMark type="radio" checked={on} />
              {choice}
            </span>
          );
        })}
      </div>
      <div className="mt-8 flex items-center justify-between text-[15px]">
        <span className="px-5 text-muted-foreground">Back</span>
        <span className="flex h-11 items-center rounded-full bg-foreground px-5 font-medium text-background">
          Next
        </span>
      </div>
    </div>
  );
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full gap-4 bg-background sm:p-4">
      <div className="flex min-w-0 flex-1 flex-col px-6 pt-5 pb-7 sm:px-10 sm:py-6 lg:flex-[1.55]">
        <Link
          href="/"
          aria-label="Survay Go home"
          className="flex h-11 w-fit items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-[34px]"
        >
          <Wordmark className="max-sm:text-xl" />
        </Link>
        <main className="flex flex-1 justify-center pt-10 sm:items-center sm:py-10">
          <div className="flex w-full max-w-[400px] flex-col">{children}</div>
        </main>
      </div>
      <aside
        aria-hidden
        className="hidden flex-1 place-items-center rounded-[28px] bg-muted p-10 lg:grid"
      >
        <SampleQuestion />
      </aside>
    </div>
  );
}
