import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").unique(),
  githubUsername: text("github_username").unique(),
  passwordHash: text("password_hash"),
  image: text("image"),
  currency: text("currency").default("USD"),
  // Set when the user picks a currency; null means "ask on first open".
  currencySetAt: timestamp("currency_set_at", { withTimezone: true }),
  timezone: text("timezone").default("UTC"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
