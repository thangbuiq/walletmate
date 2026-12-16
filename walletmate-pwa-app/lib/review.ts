import type { CurrencyCode } from "@/types";

type Draft = {
  type: "expense" | "income";
  amount: number;
  currency?: CurrencyCode;
};

export type ReviewTotals = {
  expense: Map<CurrencyCode, number>;
  income: Map<CurrencyCode, number>;
};

/** Sum the drafts under review, by type and currency (VND and USD never mix). */
export function reviewTotals(
  drafts: readonly Draft[],
  defaultCurrency: CurrencyCode,
): ReviewTotals {
  const totals: ReviewTotals = { expense: new Map(), income: new Map() };
  for (const draft of drafts) {
    if (!(draft.amount > 0)) continue;
    const bucket = totals[draft.type];
    const currency = draft.currency ?? defaultCurrency;
    bucket.set(currency, (bucket.get(currency) ?? 0) + draft.amount);
  }
  return totals;
}

export type SaveOutcome = { queued: boolean } | Error;

export type SaveSummary = {
  total: number;
  saved: number;
  queued: number;
  failed: number;
};

/** Count what happened to a batch of saves, for one toast instead of many. */
export function summarizeSaves(outcomes: readonly SaveOutcome[]): SaveSummary {
  const summary: SaveSummary = {
    total: outcomes.length,
    saved: 0,
    queued: 0,
    failed: 0,
  };
  for (const outcome of outcomes) {
    if (outcome instanceof Error) summary.failed += 1;
    else if (outcome.queued) summary.queued += 1;
    else summary.saved += 1;
  }
  return summary;
}
