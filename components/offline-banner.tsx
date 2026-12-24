"use client";

import { WifiOff } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { useOnline } from "@/hooks/use-online";

/** Shown across the top of the workspace while there is no connection. */
export function OfflineBanner() {
  if (useOnline()) return null;
  return (
    <div className="px-4 pt-3 sm:px-6">
      <Banner
        kind="warn"
        icon={WifiOff}
        className="max-sm:text-[13px]"
        action={
          <span className="text-[13px] text-muted-foreground max-sm:hidden">
            Trying again…
          </span>
        }
      >
        <span className="sm:hidden">You’re offline. Changes sync later.</span>
        <span className="max-sm:hidden">
          <b className="font-semibold">You’re offline.</b> You can open forms
          you’ve used on this device. Changes sync when you’re back.
        </span>
      </Banner>
    </div>
  );
}
