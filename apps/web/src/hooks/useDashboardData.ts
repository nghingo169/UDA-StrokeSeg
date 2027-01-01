import { useEffect, useState } from "react";

export type DashboardData<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "empty" | "success"; data: T };

export function useDashboardData<T>(load: () => Promise<T>, isEmpty: (data: T) => boolean, enabled = true, pollWhile?: (data: T) => boolean) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    revision: number;
    state: DashboardData<T>;
  }>();
  const state: DashboardData<T> =
    result?.load === load && result.revision === revision ? result.state : { status: "loading" };

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let timer: number | undefined;

    async function fetchData() {
      try {
        const data = await load();
        if (active) {
          setResult({ load, revision, state: { status: isEmpty(data) ? "empty" : "success", data } });
          if (pollWhile?.(data)) timer = window.setTimeout(fetchData, 5000);
        }
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : "The request did not complete.";
          setResult({ load, revision, state: { status: "error", message } });
        }
      }
    }

    // Leaving a live list must not refresh an open editor with background data.
    if (pollWhile || state.status === "loading") {
      // Skip effects cleaned up in the same turn (including StrictMode replay).
      queueMicrotask(() => { if (active) void fetchData(); });
    }
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [load, isEmpty, revision, enabled, pollWhile]);

  return { state, reload: () => setRevision((current) => current + 1) };
}
