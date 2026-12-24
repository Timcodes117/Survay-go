"use client";

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { Illustration, type IllustrationName } from "@/components/illustration";
import { useAuth } from "@/contexts/auth";
import { nextFromLocation } from "@/lib/auth-links";

/** Loading screen for a whole page: a moving drawing and what's happening. */
export function PageLoading({
  illustration = "loading-app",
  title,
  children,
}: {
  illustration?: IllustrationName;
  title: string;
  children?: ReactNode;
}) {
  return (
    <output className="flex min-h-[60vh] w-full flex-1 flex-col items-center justify-center px-6 pb-14 text-center">
      <Illustration name={illustration} className="w-[280px] sm:w-[360px]" />
      <span className="mt-5 text-[17px] font-semibold">{title}</span>
      {children ? (
        <span className="mt-1.5 text-sm text-muted-foreground">{children}</span>
      ) : null}
    </output>
  );
}

/** Client-side route guard. Redirects to login and back after sign-in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  if (status !== "authenticated") {
    return (
      <div className="flex min-h-svh">
        <PageLoading title="Opening your workspace">
          Fetching your forms
        </PageLoading>
      </div>
    );
  }
  return <>{children}</>;
}

/** Sends signed-in users away from the login and sign-up screens. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status !== "authenticated") return;
    router.replace(nextFromLocation());
  }, [status, router]);

  return <>{children}</>;
}
