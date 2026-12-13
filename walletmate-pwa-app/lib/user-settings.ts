import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isCurrency } from "@/lib/money";
import { isDemoUser } from "@/lib/transactions-store";
import type { CurrencyCode } from "@/types";

export type UserSettings = {
  currency: CurrencyCode;
  /** False until the user has picked a currency once. */
  currencyConfirmed: boolean;
};

// The demo account has no DB row: keep its choice in memory.
const demoSettings = new Map<string, UserSettings>();

export async function getUserSettings(userId: string): Promise<UserSettings> {
  if (isDemoUser(userId)) {
    return (
      demoSettings.get(userId) ?? { currency: "VND", currencyConfirmed: false }
    );
  }
  const rows = await db
    .select({ currency: users.currency, currencySetAt: users.currencySetAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const row = rows[0];
  return {
    currency: isCurrency(row?.currency) ? row.currency : "VND",
    currencyConfirmed: Boolean(row?.currencySetAt),
  };
}

export async function setUserCurrency(
  userId: string,
  currency: CurrencyCode,
): Promise<UserSettings> {
  const settings = { currency, currencyConfirmed: true };
  if (isDemoUser(userId)) {
    demoSettings.set(userId, settings);
    return settings;
  }
  await db
    .update(users)
    .set({ currency, currencySetAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));
  return settings;
}
