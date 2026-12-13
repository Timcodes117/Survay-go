import type React from "react";

/** Public form shell. The respondent-facing form renderer is not built yet. */
export default function PublicFormLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-dvh bg-background">{children}</div>;
}
