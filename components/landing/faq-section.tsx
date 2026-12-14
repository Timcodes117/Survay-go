"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import {
  Eyebrow,
  landingBand,
  landingContainer,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { landingFaqSection } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

/** Accordion of common questions. The first one starts open. */
export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section id="faq" aria-labelledby="faq-heading" className={landingBand}>
      <div
        className={cn(
          landingContainer,
          "flex flex-col gap-12 py-20 sm:py-24 lg:flex-row",
        )}
      >
        <div className="flex flex-1 flex-col gap-3.5">
          <Eyebrow className="bg-background">
            {landingFaqSection.eyebrow}
          </Eyebrow>
          <SectionTitle id="faq-heading">
            {landingFaqSection.title}
          </SectionTitle>
          <p className="leading-relaxed text-muted-foreground">
            Can't find yours?{" "}
            <Link href="/docs" className="underline underline-offset-4">
              Read the docs
            </Link>{" "}
            or{" "}
            <Link href="/#cta" className="underline underline-offset-4">
              get in touch
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-[2] flex-col border-t border-black/15 dark:border-white/15">
          {landingFaqSection.items.map((item, i) => {
            const isOpen = open === i;
            const panelId = `${baseId}-panel-${i}`;
            return (
              <div
                key={item.question}
                className="border-b border-black/15 dark:border-white/15"
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex min-h-15 w-full items-center justify-between gap-4 px-1 py-4.5 text-left text-[17px] font-semibold"
                  >
                    {item.question}
                    <span
                      aria-hidden
                      className="grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] border-foreground"
                    >
                      {isOpen ? (
                        <Minus className="size-4" />
                      ) : (
                        <Plus className="size-4" />
                      )}
                    </span>
                  </button>
                </h3>
                <div id={panelId} hidden={!isOpen}>
                  <p className="pr-13 pb-5 pl-1 leading-relaxed text-muted-foreground">
                    {item.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
