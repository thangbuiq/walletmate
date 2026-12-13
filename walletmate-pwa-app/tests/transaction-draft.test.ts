import { describe, expect, test } from "bun:test";
import { toEditDraft } from "@/lib/transaction-helpers";
import type { Transaction } from "@/types";

const base: Transaction = {
  id: "1",
  userId: "u",
  type: "expense",
  amount: 260_000,
  originalAmount: 10,
  currency: "USD",
  category: "Ăn uống",
  transactionDate: "2026-12-01",
  syncStatus: "synced",
  createdAt: "",
  updatedAt: "",
};

describe("toEditDraft", () => {
  test("edits the amount as entered, not the converted one", () => {
    const draft = toEditDraft(base);
    expect(draft.amount).toBe(10);
    expect(draft.currency).toBe("USD");
  });

  test("falls back to the amount, and to an empty note", () => {
    const draft = toEditDraft({ ...base, originalAmount: undefined });
    expect(draft.amount).toBe(260_000);
    expect(draft.description).toBe("");
  });
});
