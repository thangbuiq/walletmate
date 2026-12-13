import type { Currency } from "@/lib/i18n";

/** Same length for every value, so the mask never hints at the size. */
export const MASKED_NUMBER = "•••••";
export const MASKED_PERCENT = "••%";

export function formatMaskedCurrency(currency: Currency | string = "VND") {
  return currency === "USD" ? `$${MASKED_NUMBER}` : `${MASKED_NUMBER} ₫`;
}

/**
 * A screen-level reveal made by the user. It only counts while the saved
 * default is unchanged, so flipping the setting always takes effect at once.
 */
export type RevealOverride = { revealed: boolean; forHideDefault: boolean };

export function resolveRevealed(
  hideByDefault: boolean,
  override: RevealOverride | null,
): boolean {
  if (override && override.forHideDefault === hideByDefault) {
    return override.revealed;
  }
  return !hideByDefault;
}
