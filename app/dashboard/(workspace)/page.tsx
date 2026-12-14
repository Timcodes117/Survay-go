"use client";

import { FormsList, NewFormButton } from "@/components/dashboard/forms-list";
import { useAuth } from "@/contexts/auth";

export default function DashboardHomePage() {
  const { user } = useAuth();
  const firstName = user?.name.split(" ")[0];

  return (
    <div className="flex-1 p-4 sm:p-6">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {firstName ? `Welcome back, ${firstName}` : "Your forms"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Build, publish and track your forms and surveys.
            </p>
          </div>
          <NewFormButton />
        </div>
        <FormsList />
      </div>
    </div>
  );
}
