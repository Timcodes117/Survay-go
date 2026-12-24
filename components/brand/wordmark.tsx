import { cn } from "@/lib/utils";

/** The leaf mark. Takes the current text colour, so it works in both themes. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-[0.95em] shrink-0 bg-current [mask:var(--mark)_left_center/auto_100%_no-repeat]",
        className,
      )}
    />
  );
}

/** Mark and name. Set the size with a text class. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[0.45em] font-[TurretRoad] text-[22px] leading-none font-medium tracking-[0.01em] whitespace-nowrap",
        className,
      )}
    >
      <LogoMark />
      Survay Go
    </span>
  );
}
