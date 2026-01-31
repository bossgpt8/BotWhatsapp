import { db } from "./db";
import {
  botSettings,
  logs,
  type BotSettings,
  type InsertBotSettings,
  type UpdateBotSettings,
  type Log,
} from "../shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Settings
  getSettings(): Promise<BotSettings>;
  updateSettings(settings: UpdateBotSettings): Promise<BotSettings>;

  // Logs
  addLog(level: string, message: string): Promise<Log>;
  getLogs(limit?: number): Promise<Log[]>;
}

export class DatabaseStorage implements IStorage {
  async getSettings(): Promise<BotSettings> {
    const [settings] = await db.select().from(botSettings).limit(1);
    if (!settings) {
      // Create default settings if not exists
      const [newSettings] = await db
        .insert(botSettings)
        .values({
          botName: "Boss",
          ownerNumber: "2349164898577",
        })
        .returning();
      return newSettings;
    }
    return settings;
  }

  async updateSettings(updates: UpdateBotSettings): Promise<BotSettings> {
    const current = await this.getSettings();
    const [updated] = await db
      .update(botSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(botSettings.id, current.id))
      .returning();
    return updated;
  }

  async addLog(level: string, message: string): Promise<Log> {
    const [log] = await db
      .insert(logs)
      .values({
        level,
        message,
      })
      .returning();
    return log;
  }

  async getLogs(limit: number = 50): Promise<Log[]> {
    return await db
      .select()
      .from(logs)
      .orderBy(desc(logs.timestamp))
      .limit(limit);
  }

  async clearLogs(): Promise<void> {
    await db.delete(logs);
  }
}

export const storage = new DatabaseStorage();
