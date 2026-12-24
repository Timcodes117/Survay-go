import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/services";

/**
 * Loads something when a screen opens. `data` is null until the first load;
 * reloading keeps the old data on screen. `load` must be stable.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const runRef = useRef(0);

  const reload = useCallback(async () => {
    const run = ++runRef.current;
    setError(null);
    try {
      const next = await load();
      if (run === runRef.current) setData(next);
    } catch (err) {
      if (run === runRef.current) setError(errorMessage(err));
    }
  }, [load]);

  useEffect(() => {
    void reload();
    return () => {
      runRef.current += 1;
    };
  }, [reload]);

  return { data, setData, error, reload };
}
