import { cn } from "@/lib/utils";

const TINTS = [
  "bg-[#dbe7ff] text-[#1d4ed8]",
  "bg-[#fde7d3] text-[#9a4a0b]",
  "bg-[#d9f2ec] text-[#0f6b5a]",
  "bg-[#f1ecfb] text-[#5b3ba6]",
  "bg-[#fdecef] text-[#b4234a]",
];

/** Small stable number from any id, for picking a colour. */
export const hashOf = (value: string) => {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
};

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
};

/** Photo, or initials on a soft tint. The signed-in person is always blue. */
export function PersonAvatar({
  name,
  id,
  src,
  you,
  className,
}: {
  name: string;
  id?: string;
  src?: string;
  you?: boolean;
  /** Set the size and text size here; 32px by default. */
  className?: string;
}) {
  const tint = you ? TINTS[0] : TINTS[1 + (hashOf(id ?? name) % 4)];
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-semibold select-none",
        tint,
        className,
      )}
    >
      {src ? (
        // biome-ignore lint/performance/noImgElement: user photo, data or remote URL
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
