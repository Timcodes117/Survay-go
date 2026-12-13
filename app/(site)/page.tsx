import { BentoHighlightsSection } from "@/components/landing/bento-highlights-section";
import { FeatureGridSection } from "@/components/landing/feature-grid-section";
import { FinalCtaSection } from "@/components/landing/final-cta-section";
import { FloatingBrandIcons } from "@/components/landing/floating-brand-icons";
import { LandingHero } from "@/components/landing/landing-hero";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { UserFlowsSection } from "@/components/landing/user-flows-section";

/** Landing page. Header and footer come from the shared (site) layout. */
export default function Page() {
  return (
    <>
      <LandingHero />
      <FloatingBrandIcons />
      <UserFlowsSection />
      <BentoHighlightsSection />
      <FeatureGridSection />
      <TestimonialsSection />
      <FinalCtaSection />
    </>
  );
}
