"use client";

import type React from "react";
import { RequireAuth } from "@/components/auth/require-auth";

/** Every dashboard route requires a signed-in user. */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RequireAuth>{children}</RequireAuth>;
}
