import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertWalletSchema, insertTransactionSchema } from "@shared/schema";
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

  const httpServer = createServer(app);
  return httpServer;
}