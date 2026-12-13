import type { TranslationKey } from "@/lib/i18n";
import type { Transaction } from "@/types";

/**
 * Money-saving tips computed on the device from the user's own data.
 * No AI call, so they are free, instant and work offline.
 */
export type TipKind = "warning" | "savings" | "success";

export type Tip = {
  id: string;
  kind: TipKind;
  messageKey: TranslationKey;
  /** Plain values inserted into the message, e.g. {pct}. */
  values: Record<string, string | number>;
  /** Money values inserted into the message, formatted by the UI. */
  amounts: Record<string, number>;
};

const MAX_TIPS = 3;
const KIND_ORDER: Record<TipKind, number> = {
  warning: 0,
  savings: 1,
  success: 2,
};

function parseDay(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function sum(list: Transaction[]) {
  return list.reduce((total, item) => total + item.amount, 0);
}

function byCategory(list: Transaction[]) {
  const totals = new Map<string, { amount: number; count: number }>();
  for (const item of list) {
    const entry = totals.get(item.category) ?? { amount: 0, count: 0 };
    entry.amount += item.amount;
    entry.count += 1;
    totals.set(item.category, entry);
  }
  return totals;
}

export function buildTips(
  transactions: Transaction[],
  now = new Date(),
): Tip[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfMonth = today.getDate();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const prevStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  // Same number of days into last month, for a fair comparison.
  const prevSameDay = new Date(
    today.getFullYear(),
    today.getMonth() - 1,
    Math.min(
      dayOfMonth,
      new Date(today.getFullYear(), today.getMonth(), 0).getDate(),
    ),
  );
  const last30 = new Date(today);
  last30.setDate(today.getDate() - 29);

  const inRange = (item: Transaction, from: Date, to: Date) => {
    const day = parseDay(item.transactionDate);
    return day >= from && day <= to;
  };

  const expenses = transactions.filter((item) => item.type === "expense");
  const thisMonthExpenses = expenses.filter((item) =>
    inRange(item, monthStart, today),
  );
  const prevMonthExpenses = expenses.filter((item) =>
    inRange(item, prevStart, prevSameDay),
  );
  const thisMonthIncome = sum(
    transactions.filter(
      (item) => item.type === "income" && inRange(item, monthStart, today),
    ),
  );

  const tips: Tip[] = [];
  const spentNow = sum(thisMonthExpenses);
  const spentBefore = sum(prevMonthExpenses);

  // 1. Biggest category jump vs the same point last month.
  if (spentNow > 0 && spentBefore > 0) {
    const current = byCategory(thisMonthExpenses);
    const before = byCategory(prevMonthExpenses);
    let best: { category: string; ratio: number; diff: number } | null = null;
    for (const [category, { amount }] of current) {
      const previous = before.get(category)?.amount ?? 0;
      if (previous <= 0) continue;
      const diff = amount - previous;
      // "x times last month" reads easier than a percentage.
      const ratio = Math.round((amount / previous) * 10) / 10;
      // Ignore tiny categories so the tip is worth acting on.
      if (
        ratio >= 1.25 &&
        diff >= spentNow * 0.05 &&
        (!best || diff > best.diff)
      ) {
        best = { category, ratio, diff };
      }
    }
    if (best) {
      tips.push({
        id: "category-spike",
        kind: "warning",
        messageKey: "tipCategorySpike",
        values: { category: best.category, ratio: best.ratio },
        amounts: { amount: best.diff },
      });
    }
  }

  // 2. Frequent small purchases add up.
  const recent = byCategory(
    expenses.filter((item) => inRange(item, last30, today)),
  );
  let frequent: { category: string; count: number; amount: number } | null =
    null;
  for (const [category, { amount, count }] of recent) {
    if (count >= 8 && (!frequent || count > frequent.count)) {
      frequent = { category, count, amount };
    }
  }
  if (frequent) {
    tips.push({
      id: "frequent-small",
      kind: "savings",
      messageKey: "tipFrequentPurchases",
      values: { category: frequent.category, count: frequent.count },
      amounts: {
        amount: frequent.amount,
        saving: Math.round(frequent.amount * 0.25),
      },
    });
  }

  // 3. Savings rate this month.
  if (thisMonthIncome > 0) {
    const rate = Math.round(
      ((thisMonthIncome - spentNow) / thisMonthIncome) * 100,
    );
    if (rate < 20) {
      tips.push({
        id: "savings-rate-low",
        kind: "savings",
        messageKey: "tipSavingsRateLow",
        values: { rate: Math.max(rate, 0) },
        amounts: {
          target: Math.round(
            thisMonthIncome * 0.2 - (thisMonthIncome - spentNow),
          ),
        },
      });
    } else {
      tips.push({
        id: "savings-rate-good",
        kind: "success",
        messageKey: "tipSavingsRateGood",
        values: { rate },
        amounts: {},
      });
    }
  }

  // 5. Spending is lower than last month so far.
  if (spentBefore > 0 && spentNow <= spentBefore * 0.9) {
    tips.push({
      id: "spending-down",
      kind: "success",
      messageKey: "tipSpendingDown",
      values: {
        pct: Math.round(((spentBefore - spentNow) / spentBefore) * 100),
      },
      amounts: { amount: spentBefore - spentNow },
    });
  }

  return tips
    .map((tip, index) => ({ tip, index }))
    .sort(
      (a, b) =>
        KIND_ORDER[a.tip.kind] - KIND_ORDER[b.tip.kind] || a.index - b.index,
    )
    .slice(0, MAX_TIPS)
    .map(({ tip }) => tip);
}

/** Fill {name} placeholders in a translated message. */
export function fillTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}
