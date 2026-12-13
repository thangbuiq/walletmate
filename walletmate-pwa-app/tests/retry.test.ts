import { describe, expect, test } from "bun:test";
import { fetchWithRetry } from "@/lib/retry";

function fake(...results: (number | Error)[]) {
  const calls: number[] = [];
  const request = async () => {
    const next = results[calls.length] ?? 200;
    calls.push(Date.now());
    if (next instanceof Error) throw next;
    return new Response(null, { status: next });
  };
  return { calls, request };
}

const fast = { delays: [1, 2] };

describe("fetchWithRetry", () => {
  test("retries network errors and server errors", async () => {
    const { calls, request } = fake(new TypeError("Failed to fetch"), 500);
    expect((await fetchWithRetry(request, fast)).status).toBe(200);
    expect(calls).toHaveLength(3);
  });

  test("does not retry a bad request", async () => {
    const { calls, request } = fake(400);
    expect((await fetchWithRetry(request, fast)).status).toBe(400);
    expect(calls).toHaveLength(1);
  });

  test("gives up after the last delay", async () => {
    const { calls, request } = fake(502, 502, 502, 502);
    expect((await fetchWithRetry(request, fast)).status).toBe(502);
    expect(calls).toHaveLength(3);
  });

  test("does not retry once the person has waited too long", async () => {
    const { calls, request } = fake(500);
    await fetchWithRetry(request, { ...fast, budgetMs: 0 });
    expect(calls).toHaveLength(1);
  });
});
