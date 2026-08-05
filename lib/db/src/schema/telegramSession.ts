import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const telegramSessionTable = pgTable("telegram_sessions", {
  id: text("id").primaryKey().default("default"),
  sessionString: text("session_string").notNull().default(""),
  phone: text("phone"),
  name: text("name"),
  userId: text("user_id"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type TelegramSession = typeof telegramSessionTable.$inferSelect;
