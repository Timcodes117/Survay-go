import Link from "next/link";
import {
  landingContainer,
  landingSlab,
  landingUi,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { Button } from "@/components/ui/button";
import { landingFinalCta } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

const sampleForms = [
  { name: "Workshop feedback", meta: "● Live · 48 responses" },
  { name: "Event sign-up", meta: "● Live · 132 responses" },
  { name: "Team pulse check", meta: "Draft" },
  { name: "Customer intake", meta: "Draft" },
];

/** Closing call to action: copy on the left, a sample forms list on the right. */
export function FinalCtaSection() {
  return (
    <section
      id="cta"
      aria-labelledby="cta-heading"
      className={cn(landingContainer, "py-20 sm:py-24")}
    >
      <div className="flex flex-col overflow-hidden rounded-[28px] border-[1.5px] border-foreground lg:flex-row">
        <div className="flex flex-1 flex-col justify-center gap-5 p-8 sm:p-14">
          <SectionTitle id="cta-heading">{landingFinalCta.title}</SectionTitle>
          <p className="text-[17px] leading-relaxed text-muted-foreground">
            {landingFinalCta.subtitle}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="rounded-full bg-foreground px-6 text-background hover:bg-foreground/90"
            >
              <Link href={landingFinalCta.cta.href}>
                {landingFinalCta.cta.label}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-[1.5px] border-foreground px-6"
            >
              <Link href={landingFinalCta.secondaryCta.href}>
                {landingFinalCta.secondaryCta.label}
              </Link>
            </Button>
          </div>
        </div>
        <div
          aria-hidden
          className={cn(
            landingSlab,
            "relative flex flex-1 items-end pt-12 pl-8 sm:pl-12",
          )}
        >
          <span className="absolute top-2.5 left-5 font-hand text-xl">
            sample forms
          </span>
          <div className="flex flex-1 flex-col gap-3 rounded-tl-[14px] border-t border-l border-black/15 bg-background p-4.5 text-xs dark:border-white/15">
            <span className="flex items-center justify-between">
              <b className="text-[15px]">Forms</b>
              <span className="rounded-full bg-foreground px-3 py-1 font-semibold text-background">
                + New form
              </span>
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {sampleForms.map((f) => (
                <span
                  key={f.name}
                  className={cn(landingUi, "flex flex-col gap-1 p-3")}
                >
                  <b>{f.name}</b>
                  <span className="text-muted-foreground">{f.meta}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
