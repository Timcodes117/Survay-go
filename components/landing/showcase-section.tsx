import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Illustration, type IllustrationName } from "@/components/illustration";
import {
  ArrowList,
  Eyebrow,
  landingContainer,
  SectionTitle,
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
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Button>
      <hr className="my-1.5 border-0 border-t border-border" />
      <ArrowList items={row.points} />
    </div>
  );
}

function Picture({ art }: { art: IllustrationName }) {
  return (
    <div className="min-w-0 flex-[1.2] overflow-hidden rounded-3xl">
      <Illustration name={art} className="w-full" />
    </div>
  );
}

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
        <Picture art="showcase-one-at-a-time" />
      </div>

      <div className="flex flex-col-reverse gap-12 lg:flex-row lg:items-center lg:gap-16">
        <Picture art="showcase-responses" />
        <Copy row={responses} id="responses-heading" />
      </div>
    </section>
  );
}
