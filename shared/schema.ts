import { pgTable, text, serial, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const botSettings = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  ownerNumber: text("owner_number").default(""),
  botName: text("bot_name").default("Boss"),
  autoRead: boolean("auto_read").default(false),
  autoStatusRead: boolean("auto_status_read").default(false),
  publicMode: boolean("public_mode").default(true),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBotSettingsSchema = createInsertSchema(botSettings);

export type BotSettings = typeof botSettings.$inferSelect;
export type InsertBotSettings = z.infer<typeof insertBotSettingsSchema>;
export type UpdateBotSettings = Partial<InsertBotSettings>;

export const logs = pgTable("logs", {
  id: serial("id").primaryKey(),
  level: text("level").notNull(), // info, warn, error
  message: text("message").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export type Log = typeof logs.$inferSelect;

export * from "./models/chat";
export * from "./models/auth";
