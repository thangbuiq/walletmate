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
  /** The shared demo account: nothing is saved for it on the server. */
  isDemo?: boolean;
};

export async function getUserSettings(userId: string): Promise<UserSettings> {
  if (isDemoUser(userId)) {
    return { currency: "VND", currencyConfirmed: false, isDemo: true };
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
  if (isDemoUser(userId)) return { ...settings, isDemo: true };
  await db
    .update(users)
    .set({ currency, currencySetAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));
  return settings;
}
