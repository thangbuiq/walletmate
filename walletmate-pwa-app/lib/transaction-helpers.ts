import type { SpendingStreak, Transaction } from "@/types";

function parseLocalDate(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function computeSpendingStreak(
  transactions: Transaction[],
): SpendingStreak {
  if (transactions.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const dates = new Set(
    transactions.map((t) => {
      const d = parseLocalDate(t.transactionDate);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }),
  );

  const sortedDates = Array.from(dates)
    .map((d) => new Date(d + "T00:00:00"))
    .sort((a, b) => b.getTime() - a.getTime());

  if (sortedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const oneDay = 24 * 60 * 60 * 1000;

  function daysBetween(a: Date, b: Date): number {
    return Math.round((a.getTime() - b.getTime()) / oneDay);
  }

  // Current streak: count consecutive days ending today or yesterday.
  let currentStreak = 1;
  const mostRecent = sortedDates[0];
  const daysSinceMostRecent = daysBetween(today, mostRecent);

  if (daysSinceMostRecent > 1) {
    currentStreak = 0;
  } else {
    for (let i = 1; i < sortedDates.length; i++) {
      const prev = sortedDates[i - 1];
      const curr = sortedDates[i];
      if (daysBetween(prev, curr) === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  // Longest streak.
  let longestStreak = 1;
  let runningStreak = 1;
  const ascendingDates = [...sortedDates].reverse();
  for (let i = 1; i < ascendingDates.length; i++) {
    const prev = ascendingDates[i - 1];
    const curr = ascendingDates[i];
    if (daysBetween(curr, prev) === 1) {
      runningStreak++;
      longestStreak = Math.max(longestStreak, runningStreak);
    } else {
      runningStreak = 1;
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastTransactionDate: sortedDates[0].toISOString().slice(0, 10),
  };
}

/** A saved record as the edit form shows it: in the unit it was entered in. */
export function toEditDraft(transaction: Transaction) {
  return {
    type: transaction.type,
    amount: transaction.originalAmount ?? transaction.amount,
    currency: transaction.currency,
    category: transaction.category,
    description: transaction.description ?? "",
    transactionDate: transaction.transactionDate,
  };
}
