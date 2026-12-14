import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Illustration, type IllustrationName } from "@/components/illustration";
import {
  Eyebrow,
  landingContainer,
  landingSlab,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { landingHighlights } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

type Tile = {
  title: string;
  description: string;
  link: { label: string; href: string };
};

function BentoTile({ tile, art }: { tile: Tile; art: IllustrationName }) {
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
          className="inline-flex items-center gap-1.5 self-start py-2 text-sm font-semibold hover:text-muted-foreground"
        >
          {tile.link.label}
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <div className="overflow-hidden rounded-xl">
        <Illustration name={art} className="w-full" />
      </div>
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
        <BentoTile tile={formStyle} art="highlight-form-styles" />
        <BentoTile tile={aiWording} art="highlight-ai-wording" />
        <BentoTile tile={googleImport} art="highlight-import" />
      </div>
    </section>
  );
}
