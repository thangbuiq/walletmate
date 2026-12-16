import { describe, expect, test } from "bun:test";
import { reviewTotals, summarizeSaves } from "@/lib/review";

describe("reviewTotals", () => {
  test("sums by type and currency, skipping empty amounts", () => {
    const totals = reviewTotals(
      [
        { type: "expense", amount: 35_000 },
        { type: "expense", amount: 45_000 },
        { type: "expense", amount: 0 },
        { type: "expense", amount: 5, currency: "USD" },
        { type: "income", amount: 15_200_000 },
      ],
      "VND",
    );
    expect(totals.expense.get("VND")).toBe(80_000);
    expect(totals.expense.get("USD")).toBe(5);
    expect(totals.income.get("VND")).toBe(15_200_000);
  });
});

describe("summarizeSaves", () => {
  test("counts saved, queued and failed", () => {
    expect(
      summarizeSaves([
        { queued: false },
        { queued: true },
        new Error("x"),
        { queued: false },
      ]),
    ).toEqual({ total: 4, saved: 2, queued: 1, failed: 1 });
  });
});
