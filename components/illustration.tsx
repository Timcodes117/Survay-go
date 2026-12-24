"use client";

import Image from "next/image";
import { useReduceMotion } from "@/contexts/reduce-motion";

import { cn } from "@/lib/utils";

/**
 * Illustrations exported from the "Survay Go hi-fi screens" design canvas.
 * Sources live in design/illustrations/src; run
 * `node design/illustrations/export.cjs` to regenerate the SVGs in
 * public/illustrations (each has a light file and a "-dark" file).
 */
export const illustrations = {
  "hero-editor": [1136, 477],
  "step-describe": [342, 201],
  "step-shape": [342, 201],
  "step-share": [342, 201],
  "highlight-form-styles": [312, 81],
  "highlight-ai-wording": [312, 108],
  "highlight-import": [312, 96],
  "showcase-one-at-a-time": [540, 408],
  "showcase-responses": [540, 405],
  "cta-sample-forms": [568, 339],
  "not-found": [432, 311],
  "thank-you": [210, 132],
  // Small moments, built by design/illustrations/export-moments.cjs.
  "account-deleted": [320, 184],
  "credits-out": [320, 184],
  "empty-assets": [320, 184],
  "empty-billing": [320, 184],
  "empty-comments": [320, 184],
  "empty-contacts": [320, 184],
  "empty-draft": [320, 184],
  "empty-notifications": [320, 184],
  "empty-page": [320, 184],
  "empty-people": [320, 184],
  "empty-planner": [320, 184],
  "empty-questions": [320, 184],
  "empty-recents": [320, 184],
  "empty-responses": [320, 184],
  "empty-search": [320, 184],
  "empty-webhooks": [320, 184],
  "error-broken": [320, 184],
  "error-offline": [320, 184],
  "form-answered": [320, 184],
  "form-closed": [320, 184],
  "form-missing": [320, 184],
  "form-private": [320, 184],
  "form-published": [320, 184],
  "import-failed": [320, 184],
  "link-expired": [320, 184],
  "loading-app": [320, 184],
  "loading-build": [320, 184],
  "loading-form": [320, 184],
  "loading-import": [320, 184],
  "loading-results": [320, 184],
  "loading-send": [320, 184],
  "loading-upload": [320, 184],
  "mail-sent": [320, 184],
  "mic-blocked": [320, 184],
} as const satisfies Record<string, readonly [number, number]>;

export type IllustrationName = keyof typeof illustrations;

/**
 * Renders the light and dark versions of an illustration and lets the theme
 * class pick one, so there is no flash while the theme resolves.
 */
export function Illustration({
  name,
  alt = "",
  className,
  priority,
  sizes,
}: {
  name: IllustrationName;
  /** Leave empty when the illustration only decorates nearby text. */
  alt?: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const [width, height] = illustrations[name];
  const still = useReduceMotion((s) => s.on) ? "#still" : "";
  const common = {
    width,
    height,
    priority,
    sizes,
    draggable: false,
    "aria-hidden": alt ? undefined : true,
  } as const;
  return (
    <>
      <Image
        {...common}
        src={`/illustrations/${name}.svg${still}`}
        alt={alt}
        className={cn("h-auto select-none dark:hidden", className)}
      />
      <Image
        {...common}
        src={`/illustrations/${name}-dark.svg${still}`}
        alt={alt}
        className={cn("hidden h-auto select-none dark:block", className)}
      />
    </>
  );
}
