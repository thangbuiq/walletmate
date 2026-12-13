import { describe, expect, test } from "bun:test";
import {
  categoriesFor,
  categoryForType,
  normalizeCategory,
} from "@/lib/categories";
import { recentDemoTransactions } from "@/lib/demo-dates";
import { buildTips } from "@/lib/tips";
import { computeTodaySnapshot } from "@/lib/today-snapshot";
import {
  convertAmount,
  FALLBACK_USD_VND,
  toDisplayCurrency,
} from "@/lib/money";
import { formatCompactCurrency } from "@/lib/utils";
import type { Transaction } from "@/types";

const tx = (
  transactionDate: string,
  amount: number,
  type: Transaction["type"] = "expense",
): Transaction => ({
  id: `${transactionDate}-${amount}`,
  userId: "u",
  type,
  amount,
  category: "Ăn uống",
  description: "",
  transactionDate,
  currency: "VND",
  syncStatus: "synced",
  createdAt: "",
  updatedAt: "",
});

describe("income and expense categories", () => {
  test("income has its own list without spending categories", () => {
    const income = categoriesFor("income").map((c) => c.value);
    expect(income).toContain("Lương");
    expect(income).not.toContain("Ăn uống");
    expect(categoriesFor("expense").map((c) => c.value)).not.toContain("Lương");
  });

  test("switching type swaps a category that does not fit", () => {
    expect(categoryForType("Ăn uống", "income")).toBe("Lương");
    expect(categoryForType("Thưởng", "expense")).toBe("Ăn uống");
    expect(categoryForType("Khác", "income")).toBe("Khác");
  });

  test("AI categories are checked against the type", () => {
    expect(normalizeCategory("Ăn uống", "income")).toBe("Khác");
    expect(normalizeCategory("thưởng", "income")).toBe("Thưởng");
  });
});

describe("computeTodaySnapshot", () => {
  test("sums today and month to date, compared with last month", () => {
    const now = new Date(2026, 11, 13, 12);
    const snap = computeTodaySnapshot(
      [
        tx("2026-12-13", 50_000),
        tx("2026-12-13", 30_000),
        tx("2026-12-01", 120_000),
        tx("2026-12-13", 9_000_000, "income"),
        tx("2026-11-10", 100_000),
        tx("2026-11-20", 999_000), // after the same day last month
      ],
      now,
    );
    expect(snap.spentToday).toBe(80_000);
    expect(snap.countToday).toBe(2);
    expect(snap.spentMonth).toBe(200_000);
    expect(snap.monthChangePct).toBe(100);
  });

  test("no comparison without last month data", () => {
    const snap = computeTodaySnapshot([], new Date(2026, 11, 13));
    expect(snap.monthChangePct).toBeNull();
    expect(snap.spentToday).toBe(0);
  });
});

describe("recentDemoTransactions", () => {
  test("covers today and the last days so the demo has a streak and tips", () => {
    const today = new Date(2026, 11, 13);
    const recent = recentDemoTransactions(today);
    const days = new Set(recent.map((t) => t.transactionDate));
    expect(days.has("2026-12-13")).toBe(true);
    expect(days.has("2026-12-02")).toBe(true);
    expect(new Set(recent.map((t) => t.id)).size).toBe(recent.length);
    const ids = buildTips(recent, today).map((t) => t.id);
    expect(ids).toContain("frequent-small");
  });
});

describe("currency per record", () => {
  const base = tx("2026-12-13", 10);
  test("converts with the record's own rate, keeps what was entered", () => {
    const usd = { ...base, currency: "USD" as const, fxRate: 25_000 };
    const vnd = { ...base, id: "b", amount: 50_000, fxRate: 26_000 };
    const [a, b] = toDisplayCurrency([usd, vnd], "VND");
    expect(a.amount).toBe(250_000);
    expect(a.originalAmount).toBe(10);
    expect(a.currency).toBe("USD");
    expect(b.amount).toBe(50_000);
    const [c] = toDisplayCurrency([vnd], "USD");
    expect(c.amount).toBeCloseTo(1.92, 2);
  });

  test("converting twice does not compound", () => {
    const usd = { ...base, currency: "USD" as const, fxRate: 25_000 };
    const once = toDisplayCurrency([usd], "VND");
    expect(toDisplayCurrency(once, "VND")[0].amount).toBe(250_000);
    expect(toDisplayCurrency(once, "USD")[0].amount).toBe(10);
  });

  test("missing rate falls back instead of breaking totals", () => {
    expect(convertAmount(1, "USD", "VND", null)).toBe(FALLBACK_USD_VND);
  });

  test("compact VND uses K for thousands", () => {
    expect(formatCompactCurrency(913_800)).toBe("913,8K ₫");
    expect(formatCompactCurrency(9_130_000)).toBe("9,1 Tr ₫");
    expect(formatCompactCurrency(500)).toBe("500 ₫");
  });
});
