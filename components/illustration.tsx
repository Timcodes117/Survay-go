import Image from "next/image";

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
  "empty-first-form": [280, 151],
  "not-found": [432, 311],
  "thank-you": [210, 132],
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
        src={`/illustrations/${name}.svg`}
        alt={alt}
        className={cn("h-auto select-none dark:hidden", className)}
      />
      <Image
        {...common}
        src={`/illustrations/${name}-dark.svg`}
        alt={alt}
        className={cn("hidden h-auto select-none dark:block", className)}
      />
    </>
  );
}
