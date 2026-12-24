import { useCallback, useEffect, useState } from "react";

/** A small view choice remembered on this device, such as grid or list. */
export function useStoredChoice<T extends string>(
  key: string,
  options: readonly T[],
  fallback: T,
) {
  const [value, setValue] = useState<T>(fallback);
  const storageKey = `survay-go:view:${key}`;

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    const match = options.find((option) => option === saved);
    if (match) setValue(match);
  }, [storageKey, options]);

  const choose = useCallback(
    (next: T) => {
      setValue(next);
      window.localStorage.setItem(storageKey, next);
    },
    [storageKey],
  );

  return [value, choose] as const;
}
