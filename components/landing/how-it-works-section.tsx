import { Illustration } from "@/components/illustration";
import {
  Eyebrow,
  landingBand,
  landingContainer,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { landingHowItWorks } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

const stageArt = ["step-describe", "step-shape", "step-share"] as const;

/** Three numbered cards, each with a small mock of that step. */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className={landingBand}
    >
      <div className={cn(landingContainer, "py-20 sm:py-24")}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="flex min-w-[280px] flex-1 flex-col gap-3">
            <Eyebrow className="bg-background">
              {landingHowItWorks.eyebrow}
            </Eyebrow>
            <SectionTitle id="how-heading" className="max-w-2xl">
              {landingHowItWorks.title}
            </SectionTitle>
          </div>
          <p className="max-w-xs leading-relaxed text-muted-foreground">
            {landingHowItWorks.description}
          </p>
        </div>

        <ol className="mt-11 grid grid-cols-1 gap-5 md:grid-cols-3">
          {landingHowItWorks.steps.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col gap-4 rounded-[20px] border border-border bg-background p-3.5"
            >
              <div className="overflow-hidden rounded-xl">
                <Illustration name={stageArt[i]} className="w-full" />
              </div>
              <div className="flex flex-col gap-2 px-2.5 pb-2.5">
                <span className="font-mono text-[13px] text-subtle">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-xl font-semibold">{step.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
