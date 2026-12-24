"use client";

import Link from "next/link";
import { SettingsCard } from "@/components/account/parts";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoad } from "@/hooks/use-load";
import { FREE_PLAN } from "@/lib/content/plan";
import { api } from "@/lib/services";

const loadUsage = async () => {
  const [credits, forms] = await Promise.all([
    api.ai.getCredits(),
    api.forms.list(),
  ]);
  return {
    credits,
    responses: forms.reduce((sum, form) => sum + form.responseCount, 0),
    liveForms: forms.filter((form) => form.status === "published").length,
  };
};

const LOW_CREDITS = 3;

export function PlanSection() {
  const { data, error } = useLoad(loadUsage);
  const low = data !== null && data.credits <= LOW_CREDITS;
  const items = [
    {
      label: "AI credits",
      value: data && `${data.credits} left`,
      className: low ? "text-warn" : undefined,
    },
    {
      label: "Responses",
      value: data && `${data.responses} of ${FREE_PLAN.responsesPerMonth}`,
    },
    {
      label: "Live forms",
      value: data && `${data.liveForms} of ${FREE_PLAN.liveForms}`,
    },
  ];
  return (
    <>
      <SettingsCard title={FREE_PLAN.name}>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {items.map(({ label, value, className }) => (
            <div key={label} className="rounded-[14px] bg-muted p-4">
              <dt className="text-[13px] text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {value ? (
                  <span className={className}>{value}</span>
                ) : (
                  <Skeleton className="h-7 w-24" />
                )}
              </dd>
            </div>
          ))}
        </dl>
        <FieldError>{error}</FieldError>
        <div className="mt-[18px] flex items-center justify-between gap-4">
          <p className="text-[13px] text-muted-foreground">
            Planning with AI and asking it for changes uses credits.
          </p>
          <Button variant="dark" asChild>
            <Link href="/pricing">See plans</Link>
          </Button>
        </div>
      </SettingsCard>
      <SettingsCard title="Billing">
        <EmptyState
          size="sm"
          className="pt-5 pb-2"
          illustration="empty-billing"
          title="No billing yet"
        >
          Your card and invoices will live here once you’re on a paid plan.
        </EmptyState>
      </SettingsCard>
    </>
  );
}
