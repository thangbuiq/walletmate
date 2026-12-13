import type { DemoKind } from "@/lib/demo-timeline";
import type { TranslationKey } from "@/lib/i18n";
import type { CurrencyCode } from "@/types";

type Money = Record<CurrencyCode, number>;

export type DemoExample = { category: string } & (
  | { kind: "text"; text: TranslationKey; amount: Money }
  | {
      kind: "photo";
      store: TranslationKey;
      items: readonly { name: TranslationKey; price: Money }[];
    }
);

const money = (VND: number, USD: number): Money => ({ VND, USD });

// Sentences hold {amount}, filled in with the unit being shown.
export const DEMO_EXAMPLES: readonly DemoExample[] = [
  {
    kind: "text",
    category: "Ăn uống",
    text: "demoCoffee",
    amount: money(50_000, 3),
  },
  {
    kind: "photo",
    category: "Mua sắm",
    store: "demoStore",
    items: [
      { name: "demoItemMilk", price: money(89_000, 6) },
      { name: "demoItemBread", price: money(56_000, 4) },
      { name: "demoItemEggs", price: money(40_000, 2) },
    ],
  },
  {
    kind: "text",
    category: "Di chuyển",
    text: "demoRide",
    amount: money(35_000, 8),
  },
  {
    kind: "photo",
    category: "Ăn uống",
    store: "demoCafe",
    items: [
      { name: "demoItemLatte", price: money(55_000, 5) },
      { name: "demoItemCake", price: money(45_000, 4) },
    ],
  },
  {
    kind: "text",
    category: "Giải trí",
    text: "demoMovie",
    amount: money(180_000, 14),
  },
  {
    kind: "photo",
    category: "Sức khỏe",
    store: "demoPharmacy",
    items: [
      { name: "demoItemVitamin", price: money(120_000, 11) },
      { name: "demoItemMask", price: money(35_000, 3) },
    ],
  },
  {
    kind: "text",
    category: "Hóa đơn",
    text: "demoPower",
    amount: money(420_000, 25),
  },
];

export function demoAmount(example: DemoExample, currency: CurrencyCode) {
  return example.kind === "text"
    ? example.amount[currency]
    : example.items.reduce((sum, item) => sum + item.price[currency], 0);
}

/**
 * A random next round: the other kind (text, then photo, then text) and none
 * of the recently played ones, so it never looks stuck.
 */
export function nextExample(
  current: number,
  recent: readonly number[],
  random = Math.random,
) {
  const kind: DemoKind =
    DEMO_EXAMPLES[current].kind === "text" ? "photo" : "text";
  const ofKind = DEMO_EXAMPLES.map((_, i) => i).filter(
    (i) => DEMO_EXAMPLES[i].kind === kind,
  );
  const fresh = ofKind.filter((i) => !recent.includes(i));
  const pool = fresh.length ? fresh : ofKind;
  return pool[Math.floor(random() * pool.length)];
}

/** A sentence's amount as people type it: "50k" for dong, "$3" for dollars. */
export function typedAmount(value: number, currency: CurrencyCode) {
  return currency === "VND" ? `${value / 1000}k` : `$${value}`;
}
