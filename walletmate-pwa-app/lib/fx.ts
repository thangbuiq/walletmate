/**
 * Historical USD to VND rate for a given day, from the free currency-api
 * (no key). Cached per day in memory. Returns null when every source fails;
 * the record is then saved without a rate and shown with the fallback.
 */
const cache = new Map<string, number>();

const SOURCES = (day: string) => [
  `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${day}/v1/currencies/usd.min.json`,
  `https://${day}.currency-api.pages.dev/v1/currencies/usd.min.json`,
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export async function getUsdVndRate(date: string): Promise<number | null> {
  // Today's file may not be published yet: "latest" is the closest rate.
  const day = date >= todayIso() ? "latest" : date;
  const hit = cache.get(day);
  if (hit) return hit;

  for (const url of SOURCES(day)) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) continue;
      const body = (await res.json()) as { usd?: { vnd?: number } };
      const rate = body.usd?.vnd;
      if (typeof rate === "number" && rate > 0) {
        if (day !== "latest") cache.set(day, rate);
        return rate;
      }
    } catch {
      // Try the next source.
    }
  }
  return null;
}
