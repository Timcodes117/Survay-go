import Link from "next/link";
import { Illustration } from "@/components/illustration";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="flex flex-col items-center px-6 pt-[6vh] pb-20 text-center">
        <Illustration
          name="not-found"
          priority
          className="w-full max-w-[432px]"
        />
        <h1 className="mt-8 text-balance text-3xl font-medium tracking-tight sm:text-[40px]">
          This page didn&apos;t make the cut
        </h1>
        <p className="mt-3 max-w-md text-pretty text-[17px] leading-relaxed text-muted-foreground">
          The link may be old, or the page was moved. Let&apos;s get you back to
          something that works.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <Button
            asChild
            size="lg"
            className="rounded-full bg-foreground px-6 text-background hover:bg-foreground/90"
          >
            <Link href="/">Back to home</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="rounded-full px-6"
          >
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </div>
      </div>
    </SiteShell>
  );
}
