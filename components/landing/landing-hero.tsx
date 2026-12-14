"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Illustration } from "@/components/illustration";
import { Button } from "@/components/ui/button";
import { landingHero } from "@/lib/content/landing";
import { cn } from "@/lib/utils";

type LandingHeroProps = {
  className?: string;
};

export function LandingHero({ className }: LandingHeroProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section
      className={cn(
        "relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-28",
        className,
      )}
      aria-labelledby="hero-heading"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="mb-7"
          >
            <Link
              href={landingHero.badge.href}
              className="inline-flex h-8 items-center gap-2 rounded-full bg-muted pr-3.5 pl-1.5 text-[13px] transition-colors hover:bg-accent"
            >
              <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary-text">
                {landingHero.badge.tag}
              </span>
              {landingHero.badge.label}
            </Link>
          </motion.div>
          <motion.h1
            id="hero-heading"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.5,
              delay: 0.05,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="text-balance text-4xl font-normal tracking-tight text-foreground sm:text-5xl sm:leading-[1.08] lg:text-6xl"
          >
            {landingHero.headline}
          </motion.h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg"
          >
            {landingHero.subhead}
          </motion.p>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.5,
              delay: 0.15,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <Button
              asChild
              size="lg"
              className="rounded-full bg-foreground px-6 text-background hover:bg-foreground/90"
            >
              <Link href={landingHero.primaryCta.href}>
                {landingHero.primaryCta.label}
              </Link>
            </Button>
            <Button
              variant="ghost"
              asChild
              size="lg"
              className="rounded-full gap-1"
            >
              <Link href={landingHero.secondaryCta.href}>
                {landingHero.secondaryCta.label}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </motion.div>
        </div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-16 w-full"
          id="product"
        >
          <Illustration
            name="hero-editor"
            alt="The Survay Go editor: a page outline, a form page with a selected question, and the AI assistant building page 2 of 3"
            className="w-full"
            sizes="(max-width: 1200px) 100vw, 1136px"
            priority
          />
        </motion.div>
      </div>
    </section>
  );
}
