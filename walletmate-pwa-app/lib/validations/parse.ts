import { z } from "zod";

export const parsedExpenseSchema = z.object({
  type: z.enum(["expense", "income"]),
  amount: z.number().positive(),
  category: z.string(),
  description: z.string(),
  transactionDate: z.string(),
  /** Set by the batch parser when the amount is not found in the file. */
  needsReview: z.boolean().optional(),
});

export type ParsedExpense = z.infer<typeof parsedExpenseSchema>;

export const parseResultSchema = z.object({
  transactions: z.array(parsedExpenseSchema),
  /** The input held more than the API reads; only the first part was parsed. */
  truncated: z.boolean().optional().default(false),
  /** "rules" when the AI was unavailable and the API's rule-based fallback answered. */
  source: z.enum(["ai", "rules"]).optional().default("ai"),
});

export type ParseResult = z.infer<typeof parseResultSchema>;
