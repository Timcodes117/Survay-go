"use client";

import { useEffect } from "react";
import { useReduceMotion } from "@/contexts/reduce-motion";

/** Applies the saved "Reduce motion" preference when the app starts. */
export function ReduceMotion() {
  const load = useReduceMotion((s) => s.load);
  useEffect(() => load(), [load]);
  return null;
}
