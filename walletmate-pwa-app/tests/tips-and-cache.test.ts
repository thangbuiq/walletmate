import { beforeEach, describe, expect, test } from "bun:test";
import { normalizeCategory } from "@/lib/categories";
import { shiftDemoTransactions } from "@/lib/demo-dates";
import { DEMO_FIXTURE } from "@/lib/mock-db";
import { fitWithin } from "@/lib/image";
import {
  clearParseCache,
  getCachedParse,
  parseCacheKey,
  setCachedParse,
} from "@/lib/parse-cache";
import { buildTips, fillTemplate } from "@/lib/tips";
import type { ParsedExpense } from "@/lib/validations/parse";
import type { Transaction } from "@/types";

let n = 0;
const tx = (
  date: string,
  amount: number,
  category = "Ăn uống",
  type: Transaction["type"] = "expense",
): Transaction => ({
  id: `t${++n}`,
  userId: "u1",
  type,
  amount,
  category,
  transactionDate: date,
  currency: "VND",
  syncStatus: "synced",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
});

const NOW = new Date(2026, 11, 13); // 13 Dec 2026

describe("buildTips", () => {
  test("no data gives no tips", () => {
    expect(buildTips([], NOW)).toEqual([]);
  });

  test("flags a category jump vs the same point last month", () => {
    const tips = buildTips(
      [
        tx("2026-11-05", 100_000),
        tx("2026-12-05", 300_000),
        tx("2026-12-06", 50_000, "Di chuyển"),
        tx("2026-11-06", 50_000, "Di chuyển"),
      ],
      NOW,
    );
    const spike = tips.find((tip) => tip.id === "category-spike");
    expect(spike?.values).toEqual({ category: "Ăn uống", ratio: 3 });
    expect(spike?.amounts.amount).toBe(200_000);
  });

  test("ignores last-month spending after today's day of month", () => {
    // 20 Nov is past "13 days into the month", so it is not compared.
    const tips = buildTips(
      [tx("2026-11-20", 1_000_000), tx("2026-12-05", 100_000)],
      NOW,
    );
    expect(tips.some((tip) => tip.id === "spending-down")).toBe(false);
  });

  test("reports savings rate and caps the list at three, warnings first", () => {
    const items = [
      tx("2026-12-01", 10_000_000, "Lương", "income"),
      tx("2026-11-02", 1_000_000),
      tx("2026-12-02", 9_000_000),
    ];
    for (let day = 1; day <= 9; day++) {
      items.push(tx(`2026-12-0${day}`, 30_000, "Giải trí"));
    }
    const tips = buildTips(items, NOW);
    expect(tips.length).toBeLessThanOrEqual(3);
    expect(tips[0].kind).toBe("warning");
    expect(tips.some((tip) => tip.id === "savings-rate-low")).toBe(true);
  });

  test("fillTemplate replaces known placeholders only", () => {
    expect(fillTemplate("{a} and {b}", { a: 1 })).toBe("1 and {b}");
  });
});

describe("parse cache", () => {
  const parsed: ParsedExpense[] = [
    {
      type: "expense",
      amount: 50_000,
      category: "Ăn uống",
      description: "coffee",
      transactionDate: "2026-12-13",
    },
  ];

  beforeEach(() => clearParseCache());

  test("same text with other spacing or case hits the cache", () => {
    setCachedParse(parseCacheKey("Coffee 50k", "en"), parsed);
    expect(getCachedParse(parseCacheKey("  coffee   50K ", "en"))).toEqual(
      parsed,
    );
  });

  test("language is part of the key", () => {
    setCachedParse(parseCacheKey("coffee 50k", "en"), parsed);
    expect(getCachedParse(parseCacheKey("coffee 50k", "vi"))).toBeUndefined();
  });
});

describe("fitWithin", () => {
  test("shrinks the longest side and keeps the ratio", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1280, height: 960 });
  });

  test("never enlarges small images", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe("normalizeCategory", () => {
  test("matches other Unicode forms and case, falls back to Khác", () => {
    expect(normalizeCategory("Ăn uống".normalize("NFD") + " ")).toBe("Ăn uống");
    expect(normalizeCategory("ĂN UỐNG")).toBe("Ăn uống");
    expect(normalizeCategory("Food & Drink")).toBe("Khác");
    expect(normalizeCategory(undefined)).toBe("Khác");
  });
});

describe("shiftDemoTransactions", () => {
  test("shifts by whole months so day-of-month is kept", () => {
    const fixture = [
      tx("2026-06-13", 1),
      tx("2026-05-31", 1),
      tx("2026-01-01", 1),
    ];
    const shifted = shiftDemoTransactions(fixture, new Date(2026, 11, 13));
    expect(shifted.map((t: Transaction) => t.transactionDate)).toEqual([
      "2026-12-13",
      "2026-11-30", // clamped: November has 30 days
      "2026-07-01",
    ]);
  });

  test("drops entries that would land after today", () => {
    const shifted = shiftDemoTransactions(
      [tx("2026-06-13", 1), tx("2026-06-01", 1)],
      new Date(2026, 11, 5),
    );
    expect(shifted.map((t: Transaction) => t.transactionDate)).toEqual([
      "2026-12-01",
    ]);
  });

  test("real demo data has income in every month it covers", () => {
    for (const today of [new Date(2026, 11, 13), new Date(2027, 2, 1)]) {
      const data = shiftDemoTransactions(DEMO_FIXTURE, today);
      const months = new Set(data.map((t) => t.transactionDate.slice(0, 7)));
      const incomeMonths = new Set(
        data
          .filter((t) => t.type === "income")
          .map((t) => t.transactionDate.slice(0, 7)),
      );
      expect(months.size).toBeGreaterThanOrEqual(6);
      expect([...months].filter((m) => !incomeMonths.has(m))).toEqual([]);
    }
  });
});
