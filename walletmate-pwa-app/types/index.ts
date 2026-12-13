export type TransactionType = "income" | "expense";
export type SyncStatus = "synced" | "pending";
export type CurrencyCode = "VND" | "USD";

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  /** In the display currency once loaded; see originalAmount. */
  amount: number;
  /** Currency the record was entered in. Fixed once saved. */
  currency: CurrencyCode;
  /** VND per 1 USD on transactionDate, saved with the record. */
  fxRate?: number | null;
  /** The amount as entered, in `currency`. */
  originalAmount?: number;
  category: string;
  description?: string;
  transactionDate: string;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SpendingStreak {
  currentStreak: number;
  longestStreak: number;
  lastTransactionDate?: string;
}
