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
  StatusChip,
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

      <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {landingWorksWith.items.map((item) => {
          const Icon = integrationIcons[item.name] ?? Link2;
          return (
            <li
              key={item.name}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <span className="flex items-start justify-between">
                <span className="grid size-10 place-items-center rounded-full border border-border bg-card">
                  {item.name === "Google Forms" ? (
                    // biome-ignore lint/performance/noImgElement: tiny static brand mark
                    <img
                      src="/brand/google.svg"
                      alt=""
                      width={18}
                      height={18}
                      className="size-[18px]"
                    />
                  ) : (
                    <Icon
                      className="size-[18px]"
                      strokeWidth={1.8}
                      aria-hidden
                    />
                  )}
                </span>
                <StatusChip status={item.status} />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-[17px] font-semibold">{item.name}</span>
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
