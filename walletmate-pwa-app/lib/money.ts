import type { CurrencyCode, Transaction } from "@/types";

export const CURRENCIES = [
  "VND",
  "USD",
] as const satisfies readonly CurrencyCode[];

export function isCurrency(value: unknown): value is CurrencyCode {
  return value === "VND" || value === "USD";
}

/**
 * Only used when a record has no saved rate (old rows, demo data, or the rate
 * service was down when it was saved). Roughly the late-2026 market rate.
 */
export const FALLBACK_USD_VND = 26_000;

function round(amount: number, currency: CurrencyCode) {
  return currency === "VND"
    ? Math.round(amount)
    : Math.round(amount * 100) / 100;
}

/**
 * Convert with the record's own rate (VND per 1 USD on its date), so old
 * entries keep the value they had when they were made.
 */
export function convertAmount(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  usdVnd: number | null | undefined,
): number {
  if (from === to) return amount;
  const rate = usdVnd && usdVnd > 0 ? usdVnd : FALLBACK_USD_VND;
  return round(from === "USD" ? amount * rate : amount / rate, to);
}

/**
 * Express every record in the display currency for totals and charts. The
 * amount as entered is kept in originalAmount, next to its own currency.
 */
export function toDisplayCurrency(
  list: Transaction[],
  display: CurrencyCode,
): Transaction[] {
  return list.map((item) => {
    const currency = item.currency ?? "VND";
    const original = item.originalAmount ?? item.amount;
    if (currency === display) {
      return { ...item, currency, amount: original, originalAmount: original };
    }
    return {
      ...item,
      currency,
      originalAmount: original,
      amount: convertAmount(original, currency, display, item.fxRate),
    };
  });
}
