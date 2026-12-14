import { Sparkles } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  Eyebrow,
  landingContainer,
  landingSlab,
  landingUi,
  SectionTitle,
  StepRail,
  TickDot,
} from "@/components/landing/landing-ui";
import { landingHighlights } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

type Tile = {
  title: string;
  description: string;
  link: { label: string; href: string };
};

function BentoTile({ tile, art }: { tile: Tile; art: ReactNode }) {
  return (
    <div
      className={cn(
        landingSlab,
        "flex min-h-[360px] flex-col justify-between gap-8 rounded-3xl p-7",
      )}
    >
      <div className="flex flex-col gap-2">
        <h3 className="text-[21px] font-semibold">{tile.title}</h3>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          {tile.description}
        </p>
        <Link
          href={tile.link.href}
          className="self-start py-2 text-sm font-semibold underline underline-offset-4 hover:text-muted-foreground"
        >
          {tile.link.label} →
        </Link>
      </div>
      <div aria-hidden>{art}</div>
    </div>
  );
}

/** Three-tile bento with a small mock in each tile. */
export function HighlightsSection() {
  const { formStyle, aiWording, googleImport } = landingHighlights.items;
  return (
    <section
      id={landingHighlights.id}
      aria-labelledby="highlights-heading"
      className={cn(landingContainer, "pt-20 pb-10 sm:pt-24")}
    >
      <div className="flex flex-col gap-3">
        <Eyebrow>{landingHighlights.eyebrow}</Eyebrow>
        <SectionTitle id="highlights-heading" className="max-w-2xl">
          {landingHighlights.title}
        </SectionTitle>
      </div>
      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <BentoTile
          tile={formStyle}
          art={
            <div className="flex flex-col gap-2.5">
              <span className="flex rounded-[10px] bg-background p-1 text-center text-xs font-semibold">
                <span className="flex-1 py-1.5 text-muted-foreground">
                  Sections
                </span>
                <span className="flex-1 rounded-md bg-foreground py-1.5 text-background">
                  One at a time
                </span>
              </span>
              <StepRail done={3} total={5} />
            </div>
          }
        />
        <BentoTile
          tile={aiWording}
          art={
            <div
              className={cn(
                landingUi,
                "flex flex-col gap-2 px-3.5 py-3 text-xs",
              )}
            >
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Sparkles className="size-3.5" />
                Suggested label
              </span>
              <b>How likely are you to come back next year?</b>
              <span className="flex gap-1.5">
                <span className="rounded-md bg-foreground px-2.5 py-1 font-semibold text-background">
                  Use it
                </span>
                <span className="rounded-md border border-black/15 px-2.5 py-1 dark:border-white/15">
                  Try another
                </span>
              </span>
            </div>
          }
        />
        <BentoTile
          tile={googleImport}
          art={
            <div
              className={cn(
                landingUi,
                "flex flex-col gap-2 px-3.5 py-2.5 text-xs",
              )}
            >
              <span className="flex justify-between">
                <span>Event sign-up</span>
                <b>12 questions</b>
              </span>
              <span className="flex items-center gap-2">
                <TickDot />3 sections
              </span>
              <span className="flex items-center gap-2">
                <span className="grid size-[18px] place-items-center rounded-full border-[1.5px] border-foreground text-[11px] font-bold">
                  !
                </span>
                1 question to review
              </span>
            </div>
          }
        />
      </div>
    </section>
  );
}
