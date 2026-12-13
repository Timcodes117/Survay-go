import type React from "react";

/** Public, respondent-facing form shell (no sign-in required). */
export default function PublicFormLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-dvh bg-muted/30">{children}</div>;
}
