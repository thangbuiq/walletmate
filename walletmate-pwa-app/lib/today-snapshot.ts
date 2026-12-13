import { computeSpendingStreak } from "@/lib/transaction-helpers";
import type { Transaction } from "@/types";

export type TodaySnapshot = {
  spentToday: number;
  countToday: number;
  spentMonth: number;
  /** % change vs the same days of last month; null when there is nothing to compare. */
  monthChangePct: number | null;
  currentStreak: number;
  longestStreak: number;
};

function iso(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Spending today, this month so far and the logging streak, for the top of the dashboard. */
export function computeTodaySnapshot(
  transactions: Transaction[],
  now = new Date(),
): TodaySnapshot {
  const today = iso(now);
  const monthStart = iso(new Date(now.getFullYear(), now.getMonth(), 1));
  const prevStart = iso(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const lastDayPrev = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  const prevSameDay = iso(
    new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      Math.min(now.getDate(), lastDayPrev),
    ),
  );

  let spentToday = 0;
  let countToday = 0;
  let spentMonth = 0;
  let spentPrev = 0;
  for (const item of transactions) {
    if (item.type !== "expense") continue;
    const day = item.transactionDate.slice(0, 10);
    if (day === today) {
      spentToday += item.amount;
      countToday += 1;
    }
    if (day >= monthStart && day <= today) spentMonth += item.amount;
    if (day >= prevStart && day <= prevSameDay) spentPrev += item.amount;
  }

  const streak = computeSpendingStreak(transactions);
  return {
    spentToday,
    countToday,
    spentMonth,
    monthChangePct:
      spentPrev > 0
        ? Math.round(((spentMonth - spentPrev) / spentPrev) * 100)
        : null,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
  };
}
