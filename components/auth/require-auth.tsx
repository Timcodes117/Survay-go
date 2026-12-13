"use client";

import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { nextFromLocation } from "@/components/auth/google-button";
import { useAuth } from "@/contexts/auth";

export function FullPageSpinner({ label = "Loading…" }: { label?: string }) {
  return (
    <output className="flex min-h-[50vh] h-full w-full flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      {label}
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
      <div className="flex h-svh">
        <FullPageSpinner
          label={status === "loading" ? "Loading…" : "Redirecting to log in…"}
        />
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
