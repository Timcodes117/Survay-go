import {
  Download,
  LayoutPanelLeft,
  Link2,
  ListOrdered,
  type LucideIcon,
  Rows3,
  Sparkles,
  SquarePlus,
  Webhook,
} from "lucide-react";

import {
  Eyebrow,
  landingContainer,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { landingWhy, landingWorksWith } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

const integrationIcons: Record<string, LucideIcon> = {
  "Share link": Link2,
  "CSV and JSON": Download,
  "Google Forms": SquarePlus,
  Webhooks: Webhook,
};

const whyIcons: LucideIcon[] = [LayoutPanelLeft, Sparkles, Rows3, ListOrdered];

/** "Works with" grid plus the four-reason icon row. */
export function WorksWithSection() {
  return (
    <section
      id="features"
      aria-labelledby="works-with-heading"
      className={cn(landingContainer, "pt-8 pb-20 sm:pb-24")}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="flex max-w-xl flex-col gap-3">
          <Eyebrow>{landingWorksWith.eyebrow}</Eyebrow>
          <SectionTitle id="works-with-heading">
            {landingWorksWith.title}
          </SectionTitle>
        </div>
        <p className="max-w-sm text-[15px] leading-relaxed text-muted-foreground">
          {landingWorksWith.description}
        </p>
      </div>

      <ul className="mt-7 grid grid-cols-1 overflow-hidden rounded-[18px] border border-black/10 sm:grid-cols-2 lg:grid-cols-4 dark:border-white/10">
        {landingWorksWith.items.map((item) => {
          const Icon = integrationIcons[item.name] ?? Link2;
          const live = item.status === "live";
          return (
            <li
              key={item.name}
              className="-mr-px -mb-px flex flex-col gap-3.5 border-r border-b border-black/10 p-5 sm:p-6 dark:border-white/10"
            >
              <span className="flex items-start justify-between">
                <span
                  className={cn(
                    "grid size-11 place-items-center rounded-full border-[1.5px]",
                    live
                      ? "border-foreground"
                      : "border-dashed border-muted-foreground",
                  )}
                >
                  <Icon className="size-5" strokeWidth={1.7} aria-hidden />
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                    live
                      ? "border-foreground bg-foreground text-background"
                      : "border-black/15 text-muted-foreground dark:border-white/20",
                  )}
                >
                  {live ? "● Live" : "◐ Beta"}
                </span>
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">{item.name}</span>
                <span className="text-sm text-muted-foreground">
                  {item.description}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <ul
        aria-label="Why Survay Go"
        className="mt-16 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4"
      >
        {landingWhy.map((point, i) => {
          const Icon = whyIcons[i] ?? Sparkles;
          return (
            <li key={point.title} className="flex flex-col gap-2.5">
              <Icon className="size-7" strokeWidth={1.6} aria-hidden />
              <h3 className="mt-1.5 text-lg font-semibold">{point.title}</h3>
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                {point.description}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
