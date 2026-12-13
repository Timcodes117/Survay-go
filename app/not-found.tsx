import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl !font-[TurretRoad]">404</p>
      <h1 className="text-xl font-semibold">This page doesn&apos;t exist</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        The link may be broken, or the page may have moved.
      </p>
      <div className="flex gap-2">
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/">Home</Link>
        </Button>
        <Button asChild className="rounded-full !text-white">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
