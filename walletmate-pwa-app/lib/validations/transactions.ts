import { z } from "zod";

export const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive(),
  // Used on create only: a saved record keeps its currency.
  currency: z.enum(["VND", "USD"]).default("VND"),
  category: z.string().min(2).max(50),
  description: z.string().max(200).optional(),
  transactionDate: z.string().date(),
  syncStatus: z.enum(["synced", "pending"]).default("synced"),
});

export type TransactionInput = z.input<typeof transactionSchema>;
