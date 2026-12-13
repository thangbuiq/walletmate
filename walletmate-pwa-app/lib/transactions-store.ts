import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getUsdVndRate } from "@/lib/fx";
import { mockStore } from "@/lib/mock-db";
import { isCurrency } from "@/lib/money";
import type { TransactionInput } from "@/lib/validations/transactions";
import type { SyncStatus, Transaction, TransactionType } from "@/types";
import { and, desc, eq } from "drizzle-orm";

export const DEMO_USER_ID = "demo-user";

export function isDemoUser(userId: string): boolean {
  return userId === DEMO_USER_ID;
}

function normalizeAmount(value: string | number | null | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return parseFloat(value);
  return 0;
}

function mapDbTransaction(row: typeof transactions.$inferSelect): Transaction {
  return {
    id: row.id,
    userId: row.userId,
    type: row.type as TransactionType,
    amount: normalizeAmount(row.amount),
    currency: isCurrency(row.currency) ? row.currency : "VND",
    fxRate: row.fxRate == null ? null : normalizeAmount(row.fxRate),
    category: row.category,
    description: row.description ?? undefined,
    transactionDate: row.transactionDate,
    syncStatus: (row.syncStatus as SyncStatus) ?? "synced",
    createdAt: row.createdAt?.toISOString() ?? new Date().toISOString(),
    updatedAt: row.updatedAt?.toISOString() ?? new Date().toISOString(),
  };
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  if (isDemoUser(userId)) {
    return mockStore.transactions
      .filter((transaction) => transaction.userId === userId)
      .sort(
        (a, b) =>
          new Date(b.transactionDate).getTime() -
          new Date(a.transactionDate).getTime(),
      );
  }

  const rows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.transactionDate));

  return rows.map(mapDbTransaction);
}

export async function createTransaction(
  userId: string,
  input: TransactionInput,
): Promise<Transaction> {
  const now = new Date().toISOString();
  const currency = input.currency ?? "VND";
  // Rate on the transaction's own date, so totals stay true to that day.
  const fxRate = await getUsdVndRate(input.transactionDate);

  if (isDemoUser(userId)) {
    const transaction: Transaction = {
      id: crypto.randomUUID(),
      userId,
      type: input.type,
      amount: input.amount,
      currency,
      fxRate,
      category: input.category,
      description: input.description,
      transactionDate: input.transactionDate,
      syncStatus: input.syncStatus ?? "synced",
      createdAt: now,
      updatedAt: now,
    };
    mockStore.transactions.unshift(transaction);
    return transaction;
  }

  const rows = await db
    .insert(transactions)
    .values({
      userId,
      type: input.type,
      amount: String(input.amount),
      currency,
      fxRate: fxRate == null ? null : String(fxRate),
      category: input.category,
      description: input.description,
      transactionDate: input.transactionDate,
      syncStatus: input.syncStatus,
    })
    .returning();

  return mapDbTransaction(rows[0]);
}

export async function updateTransaction(
  userId: string,
  id: string,
  input: TransactionInput,
): Promise<Transaction | null> {
  // The currency is fixed once saved: drop it from edits. The rate follows
  // the date, so a new date gets that day's rate.
  const { currency: _ignored, ...changes } = input;
  void _ignored;
  const fxRate = await getUsdVndRate(input.transactionDate);

  if (isDemoUser(userId)) {
    const index = mockStore.transactions.findIndex(
      (item) => item.id === id && item.userId === userId,
    );
    if (index < 0) return null;

    mockStore.transactions[index] = {
      ...mockStore.transactions[index],
      ...changes,
      fxRate,
      updatedAt: new Date().toISOString(),
    };
    return mockStore.transactions[index];
  }

  const rows = await db
    .update(transactions)
    .set({
      fxRate: fxRate == null ? null : String(fxRate),
      type: input.type,
      amount: String(input.amount),
      category: input.category,
      description: input.description,
      transactionDate: input.transactionDate,
      syncStatus: input.syncStatus,
      updatedAt: new Date(),
    })
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning();

  if (rows.length === 0) return null;
  return mapDbTransaction(rows[0]);
}

export async function deleteTransaction(
  userId: string,
  id: string,
): Promise<Transaction | null> {
  if (isDemoUser(userId)) {
    const index = mockStore.transactions.findIndex(
      (item) => item.id === id && item.userId === userId,
    );
    if (index < 0) return null;

    const [removed] = mockStore.transactions.splice(index, 1);
    return removed;
  }

  // Scope by owner so one user can never delete another user's row.
  const rows = await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning();

  if (rows.length === 0) return null;
  return mapDbTransaction(rows[0]);
}
