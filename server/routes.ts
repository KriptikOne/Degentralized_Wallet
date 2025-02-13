import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertWalletSchema, insertTransactionSchema, insertContactSchema } from "@shared/schema";
import { z } from "zod";

export function registerRoutes(app: Express): Server {
  // AI Token route
  app.get("/api/ai-token", (_req, res) => {
    const token = process.env.REPLIT_AI_TOKEN;
    if (!token) {
      res.status(404).json({ message: "AI token not configured" });
      return;
    }
    res.json({ token });
  });

  // Wallet routes
  app.get("/api/wallets", async (_req, res) => {
    const wallets = await storage.listWallets();
    res.json(wallets);
  });

  app.get("/api/wallets/:id", async (req, res) => {
    const wallet = await storage.getWallet(parseInt(req.params.id));
    if (!wallet) {
      res.status(404).json({ message: "Wallet not found" });
      return;
    }
    res.json(wallet);
  });

  app.post("/api/wallets", async (req, res) => {
    try {
      const wallet = insertWalletSchema.parse(req.body);
      const created = await storage.createWallet(wallet);
      res.status(201).json(created);
    } catch (e) {
      if (e instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid wallet data", errors: e.errors });
        return;
      }
      throw e;
    }
  });

  // Transaction routes
  app.get("/api/wallets/:id/transactions", async (req, res) => {
    const transactions = await storage.getTransactions(parseInt(req.params.id));
    res.json(transactions);
  });

  app.post("/api/transactions", async (req, res) => {
    try {
      const transaction = insertTransactionSchema.parse(req.body);
      const created = await storage.createTransaction(transaction);
      res.status(201).json(created);
    } catch (e) {
      if (e instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid transaction data", errors: e.errors });
        return;
      }
      throw e;
    }
  });

  // Inscription routes
  app.get("/api/wallets/:id/inscriptions", async (req, res) => {
    const inscriptions = await storage.getInscriptions(parseInt(req.params.id));
    res.json(inscriptions);
  });

  // Contact routes
  app.get("/api/wallets/:id/contacts", async (req, res) => {
    const contacts = await storage.listContacts(parseInt(req.params.id));
    res.json(contacts);
  });

  app.get("/api/contacts/:id", async (req, res) => {
    const contact = await storage.getContact(parseInt(req.params.id));
    if (!contact) {
      res.status(404).json({ message: "Contact not found" });
      return;
    }
    res.json(contact);
  });

  app.post("/api/contacts", async (req, res) => {
    try {
      const contact = insertContactSchema.parse(req.body);
      const created = await storage.createContact(contact);
      res.status(201).json(created);
    } catch (e) {
      if (e instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid contact data", errors: e.errors });
        return;
      }
      throw e;
    }
  });

  app.get("/api/contacts/search", async (req, res) => {
    const { walletId, query } = req.query;
    if (!walletId || typeof walletId !== 'string') {
      res.status(400).json({ message: "walletId is required" });
      return;
    }

    const parsedWalletId = parseInt(walletId);
    if (typeof query === 'string') {
      // Try to find by name first
      const contactByName = await storage.getContactByName(query, parsedWalletId);
      if (contactByName) {
        res.json(contactByName);
        return;
      }
      // Then try by address
      const contactByAddress = await storage.getContactByAddress(query, parsedWalletId);
      if (contactByAddress) {
        res.json(contactByAddress);
        return;
      }
    }
    res.status(404).json({ message: "Contact not found" });
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteContact(id);
      res.status(204).end();
    } catch (e) {
      console.error("Error deleting contact:", e);
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}