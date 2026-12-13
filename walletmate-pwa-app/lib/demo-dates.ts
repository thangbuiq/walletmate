import type { Transaction } from "@/types";

function parseDay(value: string) {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return { y, m: (m ?? 1) - 1, d: d ?? 1 };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Move a YYYY-MM-DD date by whole months, clamping to the month's last day. */
export function addMonths(value: string, months: number): string {
  const { y, m, d } = parseDay(value);
  const index = y * 12 + m + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return `${year}-${pad(month + 1)}-${pad(Math.min(d, lastDay))}`;
}

function shiftStamp(value: string, months: number): string {
  const date = addMonths(value.slice(0, 10), months);
  return `${date}${value.slice(10) || "T00:00:00.000Z"}`;
}

/**
 * Move fixed demo data forward by whole months so its newest month is the
 * current month. Whole months keep monthly patterns intact (salary on the
 * 1st, bills on the same day), so every month has income and spending.
 * Entries that would land after today are dropped.
 */
export function shiftDemoTransactions(
  fixture: Transaction[],
  today: Date = new Date(),
): Transaction[] {
  if (fixture.length === 0) return [];
  const latest = fixture
    .map((t) => parseDay(t.transactionDate))
    .reduce((max, day) => Math.max(max, day.y * 12 + day.m), -Infinity);
  const months = today.getFullYear() * 12 + today.getMonth() - latest;
  const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  return fixture
    .map((t) => ({
      ...t,
      transactionDate: addMonths(t.transactionDate, months),
      createdAt: shiftStamp(t.createdAt, months),
      updatedAt: shiftStamp(t.updatedAt, months),
    }))
    .filter((t) => t.transactionDate <= todayIso);
}

// Everyday habits for the last two weeks, so the demo always shows a live
// streak and the tips a real user would get (frequent small buys, a spike).
const HABITS: {
  every: number;
  category: string;
  description: string;
  base: number;
}[] = [
  { every: 1, category: "Ăn uống", description: "Cà phê sáng", base: 39000 },
  { every: 3, category: "Di chuyển", description: "Grab đi làm", base: 54000 },
  { every: 4, category: "Ăn uống", description: "Trà sữa", base: 45000 },
];

/**
 * Recent demo entries dated relative to today: one coffee a day for the
 * last 12 days plus a few rides and drinks, and one weekend splurge.
 */
export function recentDemoTransactions(
  today: Date = new Date(),
): Transaction[] {
  const result: Transaction[] = [];
  const add = (
    daysAgo: number,
    category: string,
    description: string,
    amount: number,
  ) => {
    const day = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - daysAgo,
    );
    const iso = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    const stamp = `${iso}T08:00:00.000Z`;
    result.push({
      id: `demo-recent-${result.length}`,
      userId: "demo-user",
      type: "expense",
      amount,
      currency: "VND",
      category,
      description,
      transactionDate: iso,
      syncStatus: "synced",
      createdAt: stamp,
      updatedAt: stamp,
    });
  };

  for (let daysAgo = 0; daysAgo < 12; daysAgo++) {
    for (const habit of HABITS) {
      if (daysAgo % habit.every !== 0) continue;
      // Small, repeatable variation so amounts don't look copy-pasted.
      const amount =
        habit.base + ((daysAgo * 7 + habit.base / 1000) % 5) * 3000;
      add(daysAgo, habit.category, habit.description, amount);
    }
  }
  add(2, "Giải trí", "Vé concert cuối tuần", 1_250_000);
  return result;
}
