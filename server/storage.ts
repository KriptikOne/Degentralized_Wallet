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
  getContact(id: number): Promise<Contact | undefined>;
  getContactByAddress(address: string, walletId: number): Promise<Contact | undefined>;
  getContactByName(name: string, walletId: number): Promise<Contact | undefined>;
  listContacts(walletId: number): Promise<Contact[]>;
  createContact(contact: InsertContact): Promise<Contact>;
  deleteContact(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private wallets: Map<number, Wallet>;
  private transactions: Map<number, Transaction>;
  private inscriptions: Map<number, Inscription>;
  private contacts: Map<number, Contact>;
  private currentIds: { 
    wallet: number; 
    transaction: number; 
    inscription: number;
    contact: number;
  };

  constructor() {
    this.wallets = new Map();
    this.transactions = new Map();
    this.inscriptions = new Map();
    this.contacts = new Map();
    this.currentIds = { 
      wallet: 1, 
      transaction: 1, 
      inscription: 1,
      contact: 1 
    };

    // Add permanent creator contact with full information
    const creatorContact = {
      id: this.currentIds.contact++,
      walletId: 1, // Default wallet ID
      name: "GreatApe42069",
      address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH", 
      createdAt: new Date(),
      profileInfo: {
        username: "GreatApe42069",
        email: "GreatApe42069@proton.me",
        profilePicture: "https://dogeway.net/images/dogewallet/creator_profile.jpg", // Using external image URL
        bio: "Just a Crazy Ape who loves Đogecoin",
        walletAddress: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        socialLinks: {
          x: "GreatApe42069E",
          github: "GreatApe42069",
          discord: "GreatApe42069",
          telegram: "GreatApe42069",
          email: "GreatApe42069@proton.me",
          website: "x.com/Ape_stract_Art",
          additionalWebsites: [
            "t.me/Ape_stract_Art_HODLers_Chat",
            "doggy.market/nfts/ape-stract-art",
            "doge-labs.com/#/collectible/ape-stract-art",
            "doge.ordinalswallet.com/collection/ape-stract-art",
            "wonky-ord.dogeord.io/content/d2f3a4a2945d3fbaa62664f4eea6634fb9828ec2285fcddcec5d86764f5b433bi0"
          ]
        }
      }
    } as Contact;
    this.contacts.set(creatorContact.id, creatorContact);

    // Add sample inscriptions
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
    const newWallet: Wallet = { 
      ...wallet, 
      id,
      balance: wallet.balance ?? 0,
      seedPhrase: wallet.seedPhrase ?? null
    };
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
    const newTransaction: Transaction = { 
      ...transaction, 
      id,
      timestamp: new Date() 
    };
    this.transactions.set(id, newTransaction);
    return newTransaction;
  }

  async getInscriptions(walletId: number): Promise<Inscription[]> {
    return Array.from(this.inscriptions.values())
      .filter(i => i.walletId === walletId);
  }

  async createInscription(inscription: InsertInscription): Promise<Inscription> {
    const id = this.currentIds.inscription++;
    const newInscription: Inscription = { 
      ...inscription, 
      id,
      metadata: inscription.metadata || {} 
    };
    this.inscriptions.set(id, newInscription);
    return newInscription;
  }

  async getContact(id: number): Promise<Contact | undefined> {
    return this.contacts.get(id);
  }

  async getContactByAddress(address: string, walletId: number): Promise<Contact | undefined> {
    return Array.from(this.contacts.values())
      .find(c => c.address === address && c.walletId === walletId);
  }

  async getContactByName(name: string, walletId: number): Promise<Contact | undefined> {
    return Array.from(this.contacts.values())
      .find(c => c.name === name && c.walletId === walletId);
  }

  async listContacts(walletId: number): Promise<Contact[]> {
    return Array.from(this.contacts.values())
      .filter(c => c.walletId === walletId);
  }

  async createContact(contact: InsertContact): Promise<Contact> {
    const id = this.currentIds.contact++;
    const newContact: Contact = {
      ...contact,
      id,
      createdAt: new Date(),
      profileInfo: contact.profileInfo || {} // Ensure profileInfo is always defined
    };
    this.contacts.set(id, newContact);
    return newContact;
  }

  async deleteContact(id: number): Promise<void> {
    const contact = this.contacts.get(id);
    if (contact && contact.name === "GreatApe42069") {
      throw new Error("Cannot delete the creator's contact");
    }
    this.contacts.delete(id);
  }
}

export const storage = new MemStorage();