import {
  landingContainer,
  SectionTitle,
} from "@/components/landing/landing-ui";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  landingTestimonials,
  landingTestimonialsSection,
} from "@/lib/content/landing";
import { cn } from "@/lib/utils";

/** Quote row. Shows the first three quotes; the note says they are placeholders. */
export function TestimonialsSection() {
  const quotes = landingTestimonials.slice(0, 3);
  const hasPlaceholders = quotes.some((t) => t.isPlaceholder);

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className={cn(landingContainer, "py-20 sm:py-24")}
    >
      <SectionTitle id="testimonials-heading" className="max-w-xl">
        {landingTestimonialsSection.title}
      </SectionTitle>
      <ul className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
        {quotes.map((t) => (
          <li key={t.id}>
            <figure className="flex h-full flex-col justify-between gap-5">
              <blockquote className="text-lg leading-relaxed">
                <p>“{t.quote}”</p>
              </blockquote>
              <figcaption className="flex items-center gap-3 text-sm">
                <Avatar className="size-10">
                  <AvatarFallback className="text-xs font-semibold">
                    {t.initials}
                  </AvatarFallback>
                </Avatar>
                <span>
                  <b>{t.name}</b>
                  <br />
                  <span className="text-[13px] text-muted-foreground">
                    {t.handle}
                  </span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      {hasPlaceholders ? (
        <p className="mt-10 border-t-[1.5px] border-foreground pt-4.5 text-[15px] text-muted-foreground">
          {landingTestimonialsSection.subtitle}
        </p>
      ) : null}
    </section>
  );
}
