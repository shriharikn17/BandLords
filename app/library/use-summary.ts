import { useEffect, useState } from "react";

export function useSummary<T>(kind: "gigs" | "merch", slug: string) {
  const [summary, setSummary] = useState<T | "unavailable" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/library/${kind}/${encodeURIComponent(slug)}`, {
      cache: "no-store", signal: controller.signal
    })
      .then(async (response) => response.ok ? await response.json() as T : "unavailable" as const)
      .then((value) => { if (!controller.signal.aborted) setSummary(value); })
      .catch(() => { if (!controller.signal.aborted) setSummary("unavailable"); });
    return () => controller.abort();
  }, [kind, slug]);

  return summary;
}
