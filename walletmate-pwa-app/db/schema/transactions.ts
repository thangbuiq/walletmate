import {
  pgTable,
  text,
  timestamp,
  numeric,
  uuid,
  date,
  boolean,
} from "drizzle-orm/pg-core";

export const transactions = pgTable("transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull(),
  type: text("type").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  // Currency the amount was entered in; never changed after saving.
  currency: text("currency").notNull().default("VND"),
  // VND per 1 USD on transaction_date, fetched when the row is saved.
  fxRate: numeric("fx_rate", { precision: 14, scale: 4 }),
  category: text("category").notNull(),
  description: text("description"),
  transactionDate: date("transaction_date").notNull(),
  // Recurring was removed from the app; columns kept so no data is lost.
  recurring: boolean("recurring").default(false),
  recurringFreq: text("recurring_freq"),
  recurringEndDate: date("recurring_end_date"),
  syncStatus: text("sync_status").default("synced"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
