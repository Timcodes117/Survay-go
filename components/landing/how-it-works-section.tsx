import { Link2 } from "lucide-react";
import { Fragment, type ReactNode } from "react";

import {
  Eyebrow,
  landingBand,
  landingContainer,
  landingSlab,
  landingUi,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { landingHowItWorks } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

const stages: ReactNode[] = [
  <Fragment key="describe">
    <div className={cn(landingUi, "flex flex-col gap-2 p-3.5 text-[12.5px]")}>
      <span className="max-w-[84%] self-end rounded-xl rounded-br-sm bg-foreground px-2.5 py-2 text-background">
        A short feedback form for our workshop
      </span>
      <span className="max-w-[84%] self-start rounded-xl rounded-bl-sm bg-[#f2f2f2] px-2.5 py-2 dark:bg-zinc-800">
        Got it. Should answers be anonymous?
      </span>
    </div>
    <span className="absolute right-5 bottom-2 font-hand text-xl">
      type or talk
    </span>
  </Fragment>,
  <Fragment key="shape">
    <div className={cn(landingUi, "flex flex-col gap-2 p-3.5 text-[12.5px]")}>
      <b>Page 2 · Sessions</b>
      <span className="rounded-lg border border-black/15 px-2.5 py-1.5 dark:border-white/15">
        Which sessions did you attend?
      </span>
      <span className="rounded-lg border-[1.5px] border-dashed border-muted-foreground px-2.5 py-1.5 text-muted-foreground">
        + Rating · How useful was it?
      </span>
    </div>
    <span className="absolute top-3.5 right-4 rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold text-background">
      drag to reorder
    </span>
  </Fragment>,
  <div key="share" className="flex flex-col gap-2">
    <div
      className={cn(
        landingUi,
        "flex items-center gap-2 px-3 py-2.5 text-[12.5px]",
      )}
    >
      <Link2 className="size-4" aria-hidden />
      <span className="truncate text-muted-foreground">
        survaygo.app/f/workshop
      </span>
      <b className="ml-auto">Copy</b>
    </div>
    <div
      className={cn(
        landingUi,
        "flex flex-col gap-1.5 px-3 py-2.5 text-[12.5px]",
      )}
    >
      <span className="flex justify-between">
        <span>Response #12</span>
        <span className="text-muted-foreground">2 min ago</span>
      </span>
      <span className="flex justify-between">
        <span>Response #11</span>
        <span className="text-muted-foreground">9 min ago</span>
      </span>
    </div>
  </div>,
];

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
              className="flex flex-col gap-4 rounded-[20px] border border-black/10 bg-background p-3.5 dark:border-white/10"
            >
              <div
                aria-hidden
                className={cn(
                  landingSlab,
                  "relative h-[200px] overflow-hidden rounded-xl p-5",
                )}
              >
                {stages[i]}
              </div>
              <div className="flex flex-col gap-2 px-2.5 pb-2.5">
                <span className="text-[13px] font-bold tracking-[0.08em] text-muted-foreground">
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
