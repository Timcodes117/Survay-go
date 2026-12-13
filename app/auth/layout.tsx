import Image from "next/image";
import Link from "next/link";
import type React from "react";
import { RedirectIfAuthenticated } from "@/components/auth/require-auth";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full bg-background p-3 sm:p-4">
      <main className="flex min-h-full flex-1 flex-col px-5 py-6 sm:px-10 lg:w-1/2 lg:flex-none">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            src="/logo.svg"
            alt="Survay Go"
            className="h-7 w-auto dark:invert"
            width={110}
            height={28}
          />
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <RedirectIfAuthenticated>{children}</RedirectIfAuthenticated>
        </div>
      </main>
      <aside className="relative hidden flex-1 overflow-hidden rounded-[32px] bg-[#0a0a0c] lg:block">
        <Image
          src="/side.png"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
      </aside>
    </div>
  );
}
