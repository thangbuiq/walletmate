import type { Workbook, Worksheet } from "exceljs";
import type { Language } from "@/lib/i18n/translations";
import type { Transaction } from "@/types";

/**
 * Builds a ready-to-analyze workbook: a summary sheet, every transaction as a
 * filterable Excel table colored by type, and monthly and category roll-ups.
 * exceljs is passed in so callers can load it lazily (it is large).
 */

type ExcelJS = typeof import("exceljs");

const LABELS = {
  vi: {
    summary: "Tổng quan",
    transactions: "Giao dịch",
    monthly: "Theo tháng",
    categories: "Theo danh mục",
    title: "Báo cáo giao dịch WalletMate",
    exportedAt: "Ngày xuất",
    period: "Khoảng thời gian",
    count: "Số giao dịch",
    totalIncome: "Tổng thu",
    totalExpense: "Tổng chi",
    net: "Dòng tiền ròng",
    savingsRate: "Tỷ lệ tiết kiệm",
    note: "Mẹo: dùng nút lọc ở dòng tiêu đề của sheet Giao dịch. Dòng Tổng tự tính lại theo bộ lọc.",
    date: "Ngày",
    month: "Tháng",
    type: "Loại",
    category: "Danh mục",
    description: "Mô tả",
    amount: "Số tiền",
    cashFlow: "Dòng tiền (+/-)",
    enteredAmount: "Số tiền gốc",
    enteredCurrency: "Đơn vị gốc",
    income: "Thu nhập",
    expense: "Chi tiêu",
    yes: "Có",
    no: "Không",
    total: "Tổng",
    share: "Tỷ trọng chi",
    average: "Trung bình / GD",
  },
  en: {
    summary: "Summary",
    transactions: "Transactions",
    monthly: "By month",
    categories: "By category",
    title: "WalletMate transaction report",
    exportedAt: "Exported",
    period: "Period",
    count: "Transactions",
    totalIncome: "Total income",
    totalExpense: "Total expenses",
    net: "Net cash flow",
    savingsRate: "Savings rate",
    note: "Tip: use the filter buttons in the Transactions header row. The Total row recalculates for the filtered rows.",
    date: "Date",
    month: "Month",
    type: "Type",
    category: "Category",
    description: "Description",
    amount: "Amount",
    cashFlow: "Cash flow (+/-)",
    enteredAmount: "Amount entered",
    enteredCurrency: "Entered in",
    income: "Income",
    expense: "Expense",
    yes: "Yes",
    no: "No",
    total: "Total",
    share: "Share of spending",
    average: "Average / txn",
  },
} as const;

export type ExportOptions = {
  language: Language;
  currency: "VND" | "USD";
  categoryLabel: (value: string) => string;
  now?: Date;
};

const COLORS = {
  brand: "FF0D1A1C",
  brandText: "FF4FFFB0",
  incomeFill: "FFE3F6EA",
  incomeText: "FF14653A",
  expenseFill: "FFFDECEC",
  expenseText: "FF9C1C1C",
  muted: "FF5B6B6D",
};

function moneyFormat(currency: "VND" | "USD") {
  return currency === "USD"
    ? '"$"#,##0.00;[Red]-"$"#,##0.00'
    : '#,##0 "₫";[Red]-#,##0 "₫"';
}

/** "2026-12-05" as a local calendar date, so Excel shows the same day. */
function toExcelDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function columnLetter(index: number) {
  let n = index;
  let letters = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function setWidths(sheet: Worksheet, widths: number[]) {
  widths.forEach((width, i) => {
    sheet.getColumn(i + 1).width = width;
  });
}

/** Width that fits the longest value, within sensible bounds. */
export function fitWidth(values: string[], min = 10, max = 48) {
  const longest = values.reduce((n, v) => Math.max(n, v.length), 0);
  return Math.min(max, Math.max(min, longest + 3));
}

export type MonthRow = {
  month: string;
  income: number;
  expense: number;
  net: number;
  savingsRate: number | null;
};

export function summarizeByMonth(transactions: Transaction[]): MonthRow[] {
  const map = new Map<string, { income: number; expense: number }>();
  for (const t of transactions) {
    const month = t.transactionDate.slice(0, 7);
    const row = map.get(month) ?? { income: 0, expense: 0 };
    row[t.type] += t.amount;
    map.set(month, row);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, { income, expense }]) => ({
      month,
      income,
      expense,
      net: income - expense,
      savingsRate: income > 0 ? (income - expense) / income : null,
    }));
}

export type CategoryRow = {
  category: string;
  count: number;
  total: number;
  share: number;
  average: number;
};

export function summarizeExpensesByCategory(
  transactions: Transaction[],
): CategoryRow[] {
  const map = new Map<string, { count: number; total: number }>();
  let all = 0;
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const row = map.get(t.category) ?? { count: 0, total: 0 };
    row.count += 1;
    row.total += t.amount;
    all += t.amount;
    map.set(t.category, row);
  }
  return [...map.entries()]
    .map(([category, { count, total }]) => ({
      category,
      count,
      total,
      share: all > 0 ? total / all : 0,
      average: total / count,
    }))
    .sort((a, b) => b.total - a.total);
}

export function buildWorkbook(
  excel: ExcelJS,
  transactions: Transaction[],
  options: ExportOptions,
): Workbook {
  const L = LABELS[options.language];
  const now = options.now ?? new Date();
  const money = moneyFormat(options.currency);

  const sorted = [...transactions].sort((a, b) =>
    a.transactionDate.localeCompare(b.transactionDate),
  );
  const income = sorted
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const expense = sorted
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const wb = new excel.Workbook();
  wb.creator = "WalletMate";
  wb.created = now;

  // ---- Summary -----------------------------------------------------------
  const summary = wb.addWorksheet(L.summary, {
    properties: { tabColor: { argb: COLORS.brandText } },
    views: [{ showGridLines: false }],
  });
  setWidths(summary, [26, 24]);
  summary.mergeCells("A1:B1");
  const title = summary.getCell("A1");
  title.value = L.title;
  title.font = { bold: true, size: 16, color: { argb: COLORS.brandText } };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: COLORS.brand },
  };
  title.alignment = { vertical: "middle", indent: 1 };
  summary.getRow(1).height = 32;

  const first = sorted[0]?.transactionDate ?? "";
  const last = sorted.at(-1)?.transactionDate ?? "";
  const rows: Array<[string, string | number | Date, string?]> = [
    [L.exportedAt, now, "dd/mm/yyyy hh:mm"],
    [L.period, first && last ? `${first} → ${last}` : "-"],
    [L.count, sorted.length, "#,##0"],
    [L.totalIncome, income, money],
    [L.totalExpense, expense, money],
    [L.net, income - expense, money],
    [L.savingsRate, income > 0 ? (income - expense) / income : 0, "0.0%"],
  ];
  rows.forEach(([label, value, fmt], i) => {
    const row = summary.getRow(i + 3);
    row.getCell(1).value = label;
    row.getCell(1).font = { color: { argb: COLORS.muted } };
    const cell = row.getCell(2);
    cell.value = value;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "right" };
    if (fmt) cell.numFmt = fmt;
    row.height = 20;
  });
  summary.getCell("B6").font = {
    bold: true,
    color: { argb: COLORS.incomeText },
  };
  summary.getCell("B7").font = {
    bold: true,
    color: { argb: COLORS.expenseText },
  };
  summary.mergeCells(`A${rows.length + 4}:B${rows.length + 4}`);
  const note = summary.getCell(`A${rows.length + 4}`);
  note.value = L.note;
  note.font = { italic: true, size: 9, color: { argb: COLORS.muted } };
  note.alignment = { wrapText: true };
  summary.getRow(rows.length + 4).height = 30;

  // ---- Transactions --------------------------------------------------------
  const tx = wb.addWorksheet(L.transactions, {
    properties: { tabColor: { argb: "FF4F6DF5" } },
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const txRows = sorted.map((t) => [
    toExcelDate(t.transactionDate),
    t.transactionDate.slice(0, 7),
    t.type === "income" ? L.income : L.expense,
    options.categoryLabel(t.category),
    t.description ?? "",
    t.amount,
    t.type === "income" ? t.amount : -t.amount,
    // As entered, in the currency saved with the record.
    t.originalAmount ?? t.amount,
    t.currency ?? options.currency,
  ]);
  const txHeaders = [
    L.date,
    L.month,
    L.type,
    L.category,
    L.description,
    L.amount,
    L.cashFlow,
    L.enteredAmount,
    L.enteredCurrency,
  ];
  tx.addTable({
    name: "Transactions",
    ref: "A1",
    headerRow: true,
    totalsRow: true,
    style: { theme: "TableStyleMedium2", showRowStripes: false },
    columns: txHeaders.map((name, i) => ({
      name,
      filterButton: true,
      ...(i === 0 ? { totalsRowLabel: L.total } : {}),
      ...(i === 4 ? { totalsRowFunction: "count" as const } : {}),
      ...(i === 6 ? { totalsRowFunction: "sum" as const } : {}),
    })),
    rows: txRows.length > 0 ? txRows : [["", "", "", "", "", 0, 0, 0, ""]],
  });
  tx.getColumn(1).numFmt = "dd/mm/yyyy";
  tx.getColumn(6).numFmt = money;
  tx.getColumn(7).numFmt = money;
  tx.getColumn(8).numFmt = "#,##0.##";
  tx.getRow(1).height = 22;
  setWidths(tx, [
    12,
    10,
    fitWidth([L.type, L.income, L.expense]),
    fitWidth([L.category, ...txRows.map((r) => String(r[3]))], 12, 24),
    fitWidth([L.description, ...txRows.map((r) => String(r[4]))], 16, 48),
    16,
    18,
    fitWidth([L.enteredAmount], 14),
    fitWidth([L.enteredCurrency], 10),
  ]);

  // Color each row by type so income and expenses stand apart, and keep the
  // colors when the table is filtered or sorted.
  const lastRow = Math.max(txRows.length, 1) + 1;
  const range = `A2:${columnLetter(txHeaders.length)}${lastRow}`;
  const typeQuoted = (v: string) => `"${v.replace(/"/g, '""')}"`;
  tx.addConditionalFormatting({
    ref: range,
    rules: [
      {
        type: "expression",
        priority: 1,
        formulae: [`$C2=${typeQuoted(L.income)}`],
        style: {
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: { argb: COLORS.incomeFill },
          },
          font: { color: { argb: COLORS.incomeText } },
        },
      },
      {
        type: "expression",
        priority: 2,
        formulae: [`$C2=${typeQuoted(L.expense)}`],
        style: {
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: { argb: COLORS.expenseFill },
          },
        },
      },
    ],
  });

  // ---- By month ------------------------------------------------------------
  const months = summarizeByMonth(sorted);
  const monthly = wb.addWorksheet(L.monthly, {
    properties: { tabColor: { argb: "FF2DA562" } },
    views: [{ state: "frozen", ySplit: 1 }],
  });
  monthly.addTable({
    name: "ByMonth",
    ref: "A1",
    totalsRow: true,
    style: { theme: "TableStyleMedium7", showRowStripes: true },
    columns: [
      { name: L.month, filterButton: true, totalsRowLabel: L.total },
      { name: L.totalIncome, filterButton: true, totalsRowFunction: "sum" },
      { name: L.totalExpense, filterButton: true, totalsRowFunction: "sum" },
      { name: L.net, filterButton: true, totalsRowFunction: "sum" },
      {
        name: L.savingsRate,
        filterButton: true,
        totalsRowFunction: "average",
      },
    ],
    rows:
      months.length > 0
        ? months.map((m) => [
            m.month,
            m.income,
            m.expense,
            m.net,
            m.savingsRate ?? 0,
          ])
        : [["", 0, 0, 0, 0]],
  });
  [2, 3, 4].forEach((c) => (monthly.getColumn(c).numFmt = money));
  monthly.getColumn(5).numFmt = "0.0%";
  setWidths(monthly, [12, 18, 18, 18, 16]);
  if (months.length > 0) {
    monthly.addConditionalFormatting({
      ref: `E2:E${months.length + 1}`,
      rules: [
        {
          type: "dataBar",
          priority: 1,
          minLength: 0,
          maxLength: 100,
          cfvo: [
            { type: "num", value: 0 },
            { type: "num", value: 1 },
          ],
          color: { argb: "FF2DA562" },
          gradient: false,
        } as never,
      ],
    });
  }

  // ---- By category ---------------------------------------------------------
  const cats = summarizeExpensesByCategory(sorted);
  const byCategory = wb.addWorksheet(L.categories, {
    properties: { tabColor: { argb: "FFE6A832" } },
    views: [{ state: "frozen", ySplit: 1 }],
  });
  byCategory.addTable({
    name: "ByCategory",
    ref: "A1",
    totalsRow: true,
    style: { theme: "TableStyleMedium4", showRowStripes: true },
    columns: [
      { name: L.category, filterButton: true, totalsRowLabel: L.total },
      { name: L.count, filterButton: true, totalsRowFunction: "sum" },
      { name: L.totalExpense, filterButton: true, totalsRowFunction: "sum" },
      { name: L.share, filterButton: true, totalsRowFunction: "sum" },
      { name: L.average, filterButton: true },
    ],
    rows:
      cats.length > 0
        ? cats.map((c) => [
            options.categoryLabel(c.category),
            c.count,
            c.total,
            c.share,
            c.average,
          ])
        : [["", 0, 0, 0, 0]],
  });
  byCategory.getColumn(2).numFmt = "#,##0";
  byCategory.getColumn(3).numFmt = money;
  byCategory.getColumn(4).numFmt = "0.0%";
  byCategory.getColumn(5).numFmt = money;
  setWidths(byCategory, [
    fitWidth([
      L.category,
      ...cats.map((c) => options.categoryLabel(c.category)),
    ]),
    fitWidth([L.count]),
    18,
    fitWidth([L.share]),
    fitWidth([L.average], 16),
  ]);
  if (cats.length > 0) {
    byCategory.addConditionalFormatting({
      ref: `D2:D${cats.length + 1}`,
      rules: [
        {
          type: "dataBar",
          priority: 1,
          minLength: 0,
          maxLength: 100,
          cfvo: [
            { type: "num", value: 0 },
            { type: "num", value: 1 },
          ],
          color: { argb: "FFE04848" },
          gradient: false,
        } as never,
      ],
    });
  }

  return wb;
}

export function exportFileName(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `walletmate-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.xlsx`;
}

/** Builds the workbook in the browser and saves it as an .xlsx download. */
export async function downloadTransactionsXlsx(
  transactions: Transaction[],
  options: ExportOptions,
) {
  const excel = (await import("exceljs")).default as unknown as ExcelJS;
  const wb = buildWorkbook(excel, transactions, options);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = exportFileName(options.now);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
