import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="rounded-md">
          <Image
            src="/logo.svg"
            alt="Survay Go"
            width={110}
            height={28}
            className="h-7 w-auto dark:invert"
          />
        </Link>
        <Link
          href="/auth/login"
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Log in
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center px-6 pb-10 pt-[8vh] text-center">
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
      </main>
    </div>
  );
}
