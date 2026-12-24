import Image from "next/image";

export const GoogleGlyph = ({ className }: { className?: string }) => (
  <Image
    src="/brand/google.svg"
    alt=""
    width={18}
    height={18}
    className={className ?? "size-4"}
  />
);
