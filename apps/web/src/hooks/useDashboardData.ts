import { useEffect, useState } from "react";

export type DashboardData<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "empty" | "success"; data: T };

export function useDashboardData<T>(load: () => Promise<T>, isEmpty: (data: T) => boolean) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    revision: number;
    state: DashboardData<T>;
  }>();
  const state: DashboardData<T> =
    result?.load === load && result.revision === revision ? result.state : { status: "loading" };

  useEffect(() => {
    let active = true;

    async function fetchData() {
      try {
        const data = await load();
        if (active) {
          setResult({ load, revision, state: { status: isEmpty(data) ? "empty" : "success", data } });
        }
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : "The request did not complete.";
          setResult({ load, revision, state: { status: "error", message } });
        }
      }
    }

    void fetchData();
    return () => { active = false; };
  }, [load, isEmpty, revision]);

  return { state, reload: () => setRevision((current) => current + 1) };
}
