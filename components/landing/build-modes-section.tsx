import { MessageCircle, PenLine } from "lucide-react";
import Link from "next/link";
import {
  ArrowList,
  landingContainer,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { Button } from "@/components/ui/button";
import { landingBuildModes } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

/** Inverted band: planner vs canvas. Uses foreground/background so it flips in dark mode. */
export function BuildModesSection() {
  const { planner, canvas } = landingBuildModes;
  return (
    <section
      aria-labelledby="build-modes-heading"
      className="bg-foreground text-background"
    >
      <div
        className={cn(
          landingContainer,
          "flex flex-col gap-12 py-20 sm:py-24 lg:flex-row lg:items-center lg:gap-14",
        )}
      >
        <div className="flex flex-1 flex-col gap-4">
          <SectionTitle id="build-modes-heading">
            {landingBuildModes.title}
          </SectionTitle>
          <p className="max-w-md text-[17px] leading-relaxed opacity-80">
            {landingBuildModes.description}
          </p>
        </div>
        <div className="grid flex-[2] grid-cols-1 gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3.5 rounded-[20px] bg-background p-7 text-foreground">
            <span className="grid size-11 place-items-center rounded-full border-[1.5px] border-foreground">
              <MessageCircle className="size-5" strokeWidth={1.7} aria-hidden />
            </span>
            <h3 className="text-[22px] font-semibold">{planner.title}</h3>
            <ArrowList items={planner.points} />
            <Button
              asChild
              className="mt-auto self-start rounded-full bg-foreground text-background hover:bg-foreground/90"
            >
              <Link href={planner.cta.href}>{planner.cta.label}</Link>
            </Button>
          </div>
          <div className="flex flex-col gap-3.5 rounded-[20px] border border-background/25 bg-background/10 p-7">
            <span className="grid size-11 place-items-center rounded-full border-[1.5px] border-background">
              <PenLine className="size-5" strokeWidth={1.7} aria-hidden />
            </span>
            <h3 className="text-[22px] font-semibold">{canvas.title}</h3>
            <ArrowList items={canvas.points} className="opacity-90" />
            <Button
              asChild
              className="mt-auto self-start rounded-full bg-background text-foreground hover:bg-background/90"
            >
              <Link href={canvas.cta.href}>{canvas.cta.label}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
