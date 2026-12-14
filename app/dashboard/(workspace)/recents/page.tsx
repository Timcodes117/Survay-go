"use client";

import { Clock } from "lucide-react";
import { FormsList } from "@/components/dashboard/forms-list";

export default function RecentsPage() {
  return (
    <div className="flex-1 p-4 sm:p-6">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex items-center gap-3">
          <Clock className="size-6 text-muted-foreground" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Recent Activity
            </h1>
            <p className="text-sm text-muted-foreground">
              The forms you edited most recently.
            </p>
          </div>
        </div>
        <FormsList limit={6} />
      </div>
    </div>
  );
}
