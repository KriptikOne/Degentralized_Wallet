import { type Wallet, type Transaction, type Inscription, type InsertWallet, type InsertTransaction, type InsertInscription } from "@shared/schema";
import { wallets, transactions, inscriptions } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Wallet operations
  getWallet(id: number): Promise<Wallet | undefined>;
  getWalletByAddress(address: string): Promise<Wallet | undefined>;
  createWallet(wallet: InsertWallet): Promise<Wallet>;
  listWallets(): Promise<Wallet[]>;

  // Transaction operations
  getTransactions(walletId: number): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;

  // Inscription operations
  getInscriptions(walletId: number): Promise<Inscription[]>;
  createInscription(inscription: InsertInscription): Promise<Inscription>;
}

export class DatabaseStorage implements IStorage {
  async getWallet(id: number): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.id, id));
    return wallet;
  }

  async getWalletByAddress(address: string): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.address, address));
    return wallet;
  }

  async createWallet(wallet: InsertWallet): Promise<Wallet> {
    const [created] = await db.insert(wallets).values(wallet).returning();
    return created;
  }

  async listWallets(): Promise<Wallet[]> {
    return await db.select().from(wallets);
  }

  async getTransactions(walletId: number): Promise<Transaction[]> {
    return await db.select().from(transactions).where(eq(transactions.walletId, walletId));
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [created] = await db.insert(transactions).values(transaction).returning();
    return created;
  }

  async getInscriptions(walletId: number): Promise<Inscription[]> {
    return await db.select().from(inscriptions).where(eq(inscriptions.walletId, walletId));
  }

  async createInscription(inscription: InsertInscription): Promise<Inscription> {
    const [created] = await db.insert(inscriptions).values(inscription).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();