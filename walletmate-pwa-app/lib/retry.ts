// Not 500: the API already falls back to a backup model and to its rules, so a
// 500 means those failed too and asking again would only repeat the AI call.
const RETRY_STATUS = new Set([408, 429, 502, 503, 504]);
const ATTEMPT_TIMEOUT_MS = 25_000;

/**
 * Retries a request that failed for a passing reason, with exponential
 * backoff. Kept short: after `budgetMs` the failure is shown at once, and a
 * timed-out attempt is never repeated.
 */
export async function fetchWithRetry(
  request: (signal: AbortSignal) => Promise<Response>,
  { delays = [500, 1000], budgetMs = 10_000 } = {},
): Promise<Response> {
  const started = Date.now();
  for (let attempt = 0; ; attempt += 1) {
    const delay = delays[attempt];
    const canRetry = () =>
      delay !== undefined && Date.now() - started + delay < budgetMs;
    try {
      const res = await request(AbortSignal.timeout(ATTEMPT_TIMEOUT_MS));
      if (!RETRY_STATUS.has(res.status) || !canRetry()) return res;
    } catch (error) {
      // Only network failures are TypeErrors; a timeout is not retried.
      if (!(error instanceof TypeError) || !canRetry()) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
