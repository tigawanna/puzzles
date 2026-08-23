import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { ThemeWord } from "@/lib/strands/types";

/** Puzzle rows (draft + available) previously stored in games.json. */
export const games = sqliteTable("games", {
  id: text("id").primaryKey(),
  status: text("status", { enum: ["draft", "available"] }).notNull(),
  updatedAt: text("updated_at").notNull(),
  theme: text("theme").notNull(),
  date: text("date").notNull(),
  difficulty: text("difficulty", { enum: ["easy", "daily", "hard"] }).notNull(),
  letters: text("letters").notNull(),
  wordsPerHint: integer("words_per_hint").notNull(),
  words: text("words", { mode: "json" }).$type<ThemeWord[]>().notNull(),
});

/** Key/value bag for app-wide settings (e.g. which game is current). */
export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** app_settings key for the published puzzle shown on the home page. */
export const CURRENT_AVAILABLE_KEY = "current_available";
