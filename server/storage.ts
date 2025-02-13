import { type Wallet, type Transaction, type Inscription, type Contact, type InsertWallet, type InsertTransaction, type InsertInscription, type InsertContact } from "@shared/schema";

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

  // Contact operations
  getContacts(walletId: number): Promise<Contact[]>;
  createContact(contact: InsertContact): Promise<Contact>;
  getContactByAddress(walletId: number, address: string): Promise<Contact | undefined>;
  getContactByName(walletId: number, name: string): Promise<Contact | undefined>;
}

export class MemStorage implements IStorage {
  private wallets: Map<number, Wallet>;
  private transactions: Map<number, Transaction>;
  private inscriptions: Map<number, Inscription>;
  private contacts: Map<number, Contact>;
  private currentIds: { wallet: number; transaction: number; inscription: number; contact: number };

  constructor() {
    this.wallets = new Map();
    this.transactions = new Map();
    this.inscriptions = new Map();
    this.contacts = new Map();
    this.currentIds = { wallet: 1, transaction: 1, inscription: 1, contact: 1 };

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

  // Existing methods...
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

  // New contact methods
  async getContacts(walletId: number): Promise<Contact[]> {
    return Array.from(this.contacts.values())
      .filter(c => c.walletId === walletId);
  }

  async createContact(contact: InsertContact): Promise<Contact> {
    const id = this.currentIds.contact++;
    const newContact: Contact = { ...contact, id };
    this.contacts.set(id, newContact);
    return newContact;
  }

  async getContactByAddress(walletId: number, address: string): Promise<Contact | undefined> {
    return Array.from(this.contacts.values())
      .find(c => c.walletId === walletId && c.address === address);
  }

  async getContactByName(walletId: number, name: string): Promise<Contact | undefined> {
    return Array.from(this.contacts.values())
      .find(c => c.walletId === walletId && c.name === name);
  }
}

export const storage = new MemStorage();