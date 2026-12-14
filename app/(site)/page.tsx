import { BuildModesSection } from "@/components/landing/build-modes-section";
import { FaqSection } from "@/components/landing/faq-section";
import { FinalCtaSection } from "@/components/landing/final-cta-section";
import { HighlightsSection } from "@/components/landing/highlights-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { LandingHero } from "@/components/landing/landing-hero";
import { ShowcaseSection } from "@/components/landing/showcase-section";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { WorksWithSection } from "@/components/landing/works-with-section";

/** Landing page. Header and footer come from the shared (site) layout. */
export default function Page() {
  return (
    <>
      <LandingHero />
      <WorksWithSection />
      <HowItWorksSection />
      <HighlightsSection />
      <ShowcaseSection />
      <BuildModesSection />
      <TestimonialsSection />
      <FaqSection />
      <FinalCtaSection />
    </>
  );
}
