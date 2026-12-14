import Link from "next/link";

import { Illustration } from "@/components/illustration";
import {
  landingContainer,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { Button } from "@/components/ui/button";
import { landingFinalCta } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

/** Closing call to action: copy on the left, a sample forms list on the right. */
export function FinalCtaSection() {
  return (
    <section
      id="cta"
      aria-labelledby="cta-heading"
      className={cn(landingContainer, "py-20 sm:py-24")}
    >
      <div className="flex flex-col overflow-hidden rounded-[28px] border border-border-strong lg:flex-row">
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
              className="rounded-full px-6"
            >
              <Link href={landingFinalCta.secondaryCta.href}>
                {landingFinalCta.secondaryCta.label}
              </Link>
            </Button>
          </div>
        </div>
        <div className="flex flex-1 items-end">
          <Illustration name="cta-sample-forms" className="w-full" />
        </div>
      </div>
    </section>
  );
}
