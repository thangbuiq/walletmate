import type { TranslationKey } from "@/lib/i18n";

type Category = { value: string; labelKey: TranslationKey };
type TransactionType = "expense" | "income";

/**
 * Categories are stored in Vietnamese (must match walletmate-api/src/config.py).
 * The label key is only used for display. Spending and income have their own
 * lists; "Khác" (other) is in both.
 */
export const EXPENSE_CATEGORIES = [
  { value: "Ăn uống", labelKey: "food" },
  { value: "Di chuyển", labelKey: "transport" },
  { value: "Mua sắm", labelKey: "shopping" },
  { value: "Giải trí", labelKey: "entertainment" },
  { value: "Hóa đơn", labelKey: "utilities" },
  { value: "Sức khỏe", labelKey: "health" },
  { value: "Học tập", labelKey: "education" },
  { value: "Khác", labelKey: "other" },
] as const satisfies readonly Category[];

export const INCOME_CATEGORIES = [
  { value: "Lương", labelKey: "salary" },
  { value: "Thưởng", labelKey: "bonus" },
  { value: "Kinh doanh", labelKey: "business" },
  { value: "Đầu tư", labelKey: "investment" },
  { value: "Quà tặng", labelKey: "gift" },
  { value: "Khác", labelKey: "other" },
] as const satisfies readonly Category[];

export const CATEGORIES: readonly Category[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES.filter((category) => category.value !== "Khác"),
];

export const DEFAULT_CATEGORY = "Ăn uống";
export const DEFAULT_INCOME_CATEGORY = "Lương";

export function categoriesFor(type: TransactionType): readonly Category[] {
  return type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

/** Keep a category that fits the type; otherwise use the type's default. */
export function categoryForType(
  category: string,
  type: TransactionType,
): string {
  if (categoriesFor(type).some((item) => item.value === category)) {
    return category;
  }
  return type === "income" ? DEFAULT_INCOME_CATEGORY : DEFAULT_CATEGORY;
}

const LABEL_KEYS = new Map<string, TranslationKey>(
  CATEGORIES.map((category) => [category.value, category.labelKey]),
);

/** Translated label for a stored category; unknown values are shown as is. */
export function categoryLabel(
  value: string,
  t: (key: TranslationKey) => string,
): string {
  const key = LABEL_KEYS.get(value);
  return key ? t(key) : value;
}

const BY_KEY = new Map<string, string>(
  CATEGORIES.map((category) => [
    category.value.normalize("NFC").toLowerCase(),
    category.value,
  ]),
);

/**
 * Map a category from the AI onto one of ours (same text in another Unicode
 * form or case still matches). Unknown values become "Khác" so the picker is
 * never blank.
 */
export function normalizeCategory(
  value: string | undefined,
  type?: TransactionType,
): string {
  const key = (value ?? "").normalize("NFC").trim().toLowerCase();
  const match = BY_KEY.get(key) ?? "Khác";
  // An income tagged "Ăn uống" (or the other way round) becomes "Khác".
  if (type && !categoriesFor(type).some((item) => item.value === match)) {
    return "Khác";
  }
  return match;
}
