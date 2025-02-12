import { type Wallet, type Transaction, type Inscription, type InsertWallet, type InsertTransaction, type InsertInscription } from "@shared/schema";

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

export class MemStorage implements IStorage {
  private wallets: Map<number, Wallet>;
  private transactions: Map<number, Transaction>;
  private inscriptions: Map<number, Inscription>;
  private currentIds: { wallet: number; transaction: number; inscription: number };

  constructor() {
    this.wallets = new Map();
    this.transactions = new Map();
    this.inscriptions = new Map();
    this.currentIds = { wallet: 1, transaction: 1, inscription: 1 };
    
    // Add some sample inscriptions
    const sampleInscriptions = [
      "https://images.unsplash.com/photo-1642525027649-00d7397a6d4a",
      "https://images.unsplash.com/photo-1578496479914-7ef3b0193be3",
      "https://images.unsplash.com/photo-1583912267382-49a82d19bd94",
      "https://images.unsplash.com/photo-1576086476234-1103be98f096",
      "https://images.unsplash.com/photo-1579165466741-7f35e4755660"
    ];
    
    sampleInscriptions.forEach((url, i) => {
      this.inscriptions.set(i + 1, {
        id: i + 1,
        walletId: 1,
        type: "image",
        content: url,
        metadata: { title: `Inscription ${i + 1}` }
      });
    });
    this.currentIds.inscription = sampleInscriptions.length + 1;
  }

  async getWallet(id: number): Promise<Wallet | undefined> {
    return this.wallets.get(id);
  }

  async getWalletByAddress(address: string): Promise<Wallet | undefined> {
    return Array.from(this.wallets.values()).find(w => w.address === address);
  }

  async createWallet(wallet: InsertWallet): Promise<Wallet> {
    const id = this.currentIds.wallet++;
    const newWallet: Wallet = { ...wallet, id };
    this.wallets.set(id, newWallet);
    return newWallet;
  }

  async listWallets(): Promise<Wallet[]> {
    return Array.from(this.wallets.values());
  }

  async getTransactions(walletId: number): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .filter(t => t.walletId === walletId);
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const id = this.currentIds.transaction++;
    const newTransaction: Transaction = { ...transaction, id };
    this.transactions.set(id, newTransaction);
    return newTransaction;
  }

  async getInscriptions(walletId: number): Promise<Inscription[]> {
    return Array.from(this.inscriptions.values())
      .filter(i => i.walletId === walletId);
  }

  async createInscription(inscription: InsertInscription): Promise<Inscription> {
    const id = this.currentIds.inscription++;
    const newInscription: Inscription = { ...inscription, id };
    this.inscriptions.set(id, newInscription);
    return newInscription;
  }
}

export const storage = new MemStorage();
