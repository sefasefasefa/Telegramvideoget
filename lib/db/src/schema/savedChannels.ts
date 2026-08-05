import { pgTable, text, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

export const savedChannelsTable = pgTable("saved_channels", {
  channelId: text("channel_id").primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull(),
  username: text("username"),
  hasTopics: boolean("has_topics").notNull().default(false),
  selectedTopics: jsonb("selected_topics").$type<number[]>(),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SavedChannel = typeof savedChannelsTable.$inferSelect;
