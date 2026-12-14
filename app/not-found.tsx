import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="flex flex-col items-center px-6 pb-16 pt-[6vh] text-center">
        <p className="!font-[TurretRoad] text-7xl leading-none sm:text-8xl">
          404
        </p>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          The link may be broken, or the page may have moved.
        </p>
        <div className="mt-6 flex gap-2">
          <Button asChild variant="secondary" className="rounded-full">
            <Link href="/">Home</Link>
          </Button>
          <Button asChild className="rounded-full">
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </div>
        {/* Doodle slot: swap public/illustrations/404-doodle.svg for the final art. */}
        <Image
          src="/illustrations/404-doodle.svg"
          alt=""
          width={640}
          height={300}
          priority
          className="mt-10 h-auto w-full max-w-[640px] dark:invert"
        />
      </div>
    </SiteShell>
  );
}
