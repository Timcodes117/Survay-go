"use client";

import { useTheme } from "next-themes";
import { type ReactNode, useEffect, useState } from "react";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingNav } from "@/components/landing/landing-nav";

/** Marketing chrome (nav + footer) for content pages. */
export function SiteShell({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const logoSrc =
    mounted && resolvedTheme === "dark" ? "/logo-white.svg" : "/logo.svg";

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <LandingNav logoSrc={logoSrc} />
      <main>{children}</main>
      <LandingFooter />
    </div>
  );
}

export function ContentPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <header className="mb-10 space-y-3">
        {eyebrow ? (
          <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>
        ) : null}
        <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
        {intro ? (
          <p className="text-lg text-muted-foreground">{intro}</p>
        ) : null}
      </header>
      <div className="space-y-8 text-[15px] leading-7 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:text-muted-foreground [&_ul]:space-y-1 [&_ul]:text-muted-foreground">
        {children}
      </div>
    </article>
  );
}
