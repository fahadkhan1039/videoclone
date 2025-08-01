import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const coinOrders = pgTable("coin_orders", {
  id: serial("id").primaryKey(),
  tiktokUsername: text("tiktok_username").notNull(),
  coinAmount: integer("coin_amount").notNull(),
  totalPrice: integer("total_price").notNull(), // in kobo
  transactionRef: text("transaction_ref").notNull().unique(),
  status: text("status").notNull().default("pending"), // pending, completed, failed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const giveawayEntries = pgTable("giveaway_entries", {
  id: serial("id").primaryKey(),
  tiktokUsername: text("tiktok_username").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCoinOrderSchema = createInsertSchema(coinOrders).pick({
  tiktokUsername: true,
  coinAmount: true,
  totalPrice: true,
  transactionRef: true,
}).extend({
  tiktokUsername: z.string().min(1, "TikTok username is required").regex(/^@[a-zA-Z0-9_.]+$/, "Please enter a valid TikTok username starting with @"),
  coinAmount: z.number().min(100, "Minimum 100 coins required").max(50000, "Maximum 50,000 coins allowed"),
  totalPrice: z.number().min(1700, "Minimum price is ₦17.00"), // in kobo (100 coins * 17 = 1700 kobo)
});

export const insertGiveawayEntrySchema = createInsertSchema(giveawayEntries).pick({
  tiktokUsername: true,
}).extend({
  tiktokUsername: z.string().min(1, "TikTok username is required").regex(/^@[a-zA-Z0-9_.]+$/, "Please enter a valid TikTok username starting with @"),
});

// TikTok Profile Verification Schema
export const tiktokProfileSchema = z.object({
  username: z.string(),
  displayName: z.string(),
  avatarUrl: z.string(), // Allow both URLs and local paths
  isVerified: z.boolean(),
  exists: z.boolean(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCoinOrder = z.infer<typeof insertCoinOrderSchema>;
export type CoinOrder = typeof coinOrders.$inferSelect;
export type InsertGiveawayEntry = z.infer<typeof insertGiveawayEntrySchema>;
export type GiveawayEntry = typeof giveawayEntries.$inferSelect;
export type TikTokProfile = z.infer<typeof tiktokProfileSchema>;
