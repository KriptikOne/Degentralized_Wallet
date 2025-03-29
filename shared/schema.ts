import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const wallets = pgTable("wallets", {
  id: serial("id").primaryKey(),
  address: text("address").notNull().unique(),
  privateKey: text("private_key").notNull(),
  seedPhrase: text("seed_phrase"),
  balance: integer("balance").notNull().default(0),
  name: text("name").notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  walletId: integer("wallet_id").notNull(),
  type: text("type", { enum: ["send", "receive"] }).notNull(),
  amount: integer("amount").notNull(),
  toAddress: text("to_address").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  status: text("status", { enum: ["pending", "confirmed"] }).notNull(),
});

export const inscriptions = pgTable("inscriptions", {
  id: serial("id").primaryKey(),
  walletId: integer("wallet_id").notNull(),
  type: text("type", { enum: ["image", "token"] }).notNull(),
  content: text("content").notNull(), // URL for images, token details for tokens
  metadata: jsonb("metadata"),
});

// New contacts table for storing friend's addresses
export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  walletId: integer("wallet_id").notNull(), // Reference to the wallet that owns this contact
  name: text("name").notNull(), // Friendly name for the contact
  address: text("address").notNull(), // Dogecoin address of the contact
  createdAt: timestamp("created_at").notNull().defaultNow(),
  profileInfo: jsonb("profile_info"), // JSON containing profile information and social links
});

export const insertWalletSchema = createInsertSchema(wallets).omit({ id: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true });
export const insertInscriptionSchema = createInsertSchema(inscriptions).omit({ id: true });
export const insertContactSchema = createInsertSchema(contacts, {
  profileInfo: z.any().optional(),
}).omit({ id: true, createdAt: true });

export type Wallet = typeof wallets.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Inscription = typeof inscriptions.$inferSelect;
export type Contact = typeof contacts.$inferSelect;
export type InsertWallet = z.infer<typeof insertWalletSchema>;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type InsertInscription = z.infer<typeof insertInscriptionSchema>;
export type InsertContact = z.infer<typeof insertContactSchema>;