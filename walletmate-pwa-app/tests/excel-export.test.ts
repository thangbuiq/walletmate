import { describe, expect, test } from "bun:test";
import ExcelJS from "exceljs";
import {
  buildWorkbook,
  exportFileName,
  fitWidth,
  summarizeByMonth,
  summarizeExpensesByCategory,
} from "@/lib/export/excel";
import type { Transaction } from "@/types";

function txn(over: Partial<Transaction>): Transaction {
  return {
    id: Math.random().toString(36),
    userId: "u",
    type: "expense",
    amount: 100,
    category: "Ăn uống",
    transactionDate: "2026-11-02",
    currency: "VND",
    syncStatus: "synced",
    createdAt: "",
    updatedAt: "",
    ...over,
  };
}

const data: Transaction[] = [
  txn({
    type: "income",
    amount: 1000,
    category: "Lương",
    transactionDate: "2026-11-01",
  }),
  txn({ amount: 300, transactionDate: "2026-11-03", description: "Cơm" }),
  txn({
    amount: 100,
    category: "Di chuyển",
    transactionDate: "2026-12-01",
  }),
  txn({
    type: "income",
    amount: 1000,
    category: "Lương",
    transactionDate: "2026-12-01",
  }),
];

describe("summaries", () => {
  test("by month", () => {
    expect(summarizeByMonth(data)).toEqual([
      {
        month: "2026-11",
        income: 1000,
        expense: 300,
        net: 700,
        savingsRate: 0.7,
      },
      {
        month: "2026-12",
        income: 1000,
        expense: 100,
        net: 900,
        savingsRate: 0.9,
      },
    ]);
  });

  test("by category, largest spending first", () => {
    const rows = summarizeExpensesByCategory(data);
    expect(rows.map((r) => r.category)).toEqual(["Ăn uống", "Di chuyển"]);
    expect(rows[0].share).toBeCloseTo(0.75);
  });
});

describe("workbook", () => {
  test("has the four sheets with tables, formats and widths, and survives a round trip", async () => {
    const wb = buildWorkbook(ExcelJS, data, {
      language: "vi",
      currency: "VND",
      categoryLabel: (c) => c,
      now: new Date(2026, 11, 13),
    });
    const buffer = await wb.xlsx.writeBuffer();
    const back = new ExcelJS.Workbook();
    await back.xlsx.load(buffer as ArrayBuffer);

    expect(back.worksheets.map((s) => s.name)).toEqual([
      "Tổng quan",
      "Giao dịch",
      "Theo tháng",
      "Theo danh mục",
    ]);
    const tx = back.getWorksheet("Giao dịch")!;
    expect(tx.getCell("A1").value).toBe("Ngày");
    expect(tx.getCell("C2").value).toBe("Thu nhập");
    expect(tx.getCell("G3").value).toBe(-300);
    expect(tx.getColumn(6).numFmt).toContain("₫");
    expect(tx.getColumn(5).width).toBeGreaterThanOrEqual(16);
    // Header + 4 rows + totals row.
    expect(tx.rowCount).toBe(6);
    expect(back.getWorksheet("Tổng quan")!.getCell("B6").value).toBe(2000);
  });

  test("works with no transactions", async () => {
    const wb = buildWorkbook(ExcelJS, [], {
      language: "en",
      currency: "USD",
      categoryLabel: (c) => c,
    });
    const buffer = await wb.xlsx.writeBuffer();
    expect(buffer.byteLength).toBeGreaterThan(0);
  });
});

test("helpers", () => {
  expect(fitWidth(["ab"])).toBe(10);
  expect(fitWidth(["x".repeat(100)])).toBe(48);
  expect(exportFileName(new Date(2026, 0, 5))).toBe(
    "walletmate-2026-01-05.xlsx",
  );
});
