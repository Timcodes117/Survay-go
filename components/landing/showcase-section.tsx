import { ArrowUpRight, Download } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowList,
  Eyebrow,
  landingContainer,
  landingSlab,
  landingUi,
  SectionTitle,
  StepRail,
  TickDot,
} from "@/components/landing/landing-ui";
import { Button } from "@/components/ui/button";
import { landingShowcase } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

type Row = (typeof landingShowcase)[keyof typeof landingShowcase];

function Copy({ row, id }: { row: Row; id: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4.5">
      <Eyebrow>{row.eyebrow}</Eyebrow>
      <SectionTitle id={id}>{row.title}</SectionTitle>
      <p className="max-w-[470px] text-[17px] leading-relaxed text-muted-foreground">
        {row.description}
      </p>
      <Button
        asChild
        className="self-start rounded-full bg-foreground text-background hover:bg-foreground/90"
      >
        <Link href={row.cta.href}>
          {row.cta.label}
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </Button>
      <hr className="my-1.5 border-0 border-t-2 border-dashed border-black/15 dark:border-white/15" />
      <ArrowList items={row.points} />
    </div>
  );
}

function Picture({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden
      className={cn(
        landingSlab,
        "relative h-[400px] min-w-0 flex-[1.2] overflow-hidden rounded-3xl sm:h-[440px]",
      )}
    >
      {children}
    </div>
  );
}

const bars = [30, 45, 40, 70, 100, 60, 50];

/** Two alternating copy + picture rows. */
export function ShowcaseSection() {
  const { respondents, responses } = landingShowcase;
  return (
    <section
      aria-label="Product details"
      className={cn(
        landingContainer,
        "flex flex-col gap-24 pt-16 pb-20 sm:gap-28 sm:pb-24",
      )}
    >
      <div className="flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-16">
        <Copy row={respondents} id="respondents-heading" />
        <Picture>
          <div
            className={cn(
              landingUi,
              "absolute inset-x-6 inset-y-8 flex flex-col gap-4 p-6 sm:inset-x-14 sm:inset-y-14 sm:p-7",
            )}
          >
            <StepRail done={2} total={5} />
            <span className="text-[13px] text-muted-foreground">
              Question 2 of 5
            </span>
            <b className="text-[22px] leading-tight">
              Which sessions did you attend?
            </b>
            <span className="flex items-center gap-2.5 rounded-[10px] border-[1.5px] border-foreground px-3.5 py-3 text-sm">
              <TickDot />
              Hands-on lab
            </span>
            <span className="rounded-[10px] border border-black/15 px-3.5 py-3 text-sm dark:border-white/15">
              Morning keynote
            </span>
            <span className="mt-auto flex justify-between text-sm font-semibold">
              <span className="rounded-full border-[1.5px] border-foreground px-5 py-2.5">
                Back
              </span>
              <span className="rounded-full bg-foreground px-5 py-2.5 text-background">
                Next
              </span>
            </span>
          </div>
        </Picture>
      </div>

      <div className="flex flex-col-reverse gap-12 lg:flex-row lg:items-center lg:gap-16">
        <Picture>
          <div
            className={cn(
              landingUi,
              "absolute inset-x-6 top-6 flex flex-col gap-3 p-4.5 text-xs sm:inset-x-12 sm:top-12",
            )}
          >
            <span className="flex justify-between">
              <b className="text-sm">Responses per day</b>
              <span className="text-muted-foreground">Last 7 days</span>
            </span>
            <span className="flex h-[120px] items-end gap-2.5">
              {bars.map((h, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative list
                  key={i}
                  className={cn(
                    "flex-1 rounded-t",
                    h === 100
                      ? "bg-foreground"
                      : "bg-black/12 dark:bg-white/15",
                  )}
                  style={{ height: `${h}%` }}
                />
              ))}
            </span>
          </div>
          <div
            className={cn(
              landingUi,
              "absolute bottom-8 left-6 flex w-[250px] flex-col gap-1.5 px-3.5 py-3 text-xs shadow-lg sm:left-12 sm:bottom-10",
            )}
          >
            <b>Which sessions did you attend?</b>
            <span className="flex items-center gap-2">
              <span className="h-2 w-[70%] rounded bg-foreground" />
              Lab
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-[45%] rounded bg-black/15 dark:bg-white/20" />
              Keynote
            </span>
          </div>
          <div
            className={cn(
              landingUi,
              "absolute right-6 bottom-14 hidden items-center gap-2 px-3 py-2.5 text-xs shadow-lg sm:flex sm:right-10",
            )}
          >
            <Download className="size-4" />
            <b>Export CSV</b>
          </div>
        </Picture>
        <Copy row={responses} id="responses-heading" />
      </div>
    </section>
  );
}
