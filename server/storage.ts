import { users, coinOrders, giveawayEntries, type User, type InsertUser, type CoinOrder, type InsertCoinOrder, type GiveawayEntry, type InsertGiveawayEntry } from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Coin order methods
  createCoinOrder(order: InsertCoinOrder): Promise<CoinOrder>;
  getCoinOrder(id: number): Promise<CoinOrder | undefined>;
  getCoinOrderByTransactionRef(transactionRef: string): Promise<CoinOrder | undefined>;
  updateCoinOrderStatus(id: number, status: string): Promise<CoinOrder | undefined>;
  getAllCoinOrders(): Promise<CoinOrder[]>;
  
  // Giveaway methods
  createGiveawayEntry(entry: InsertGiveawayEntry): Promise<GiveawayEntry>;
  getGiveawayEntry(username: string): Promise<GiveawayEntry | undefined>;
  getAllGiveawayEntries(): Promise<GiveawayEntry[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private coinOrders: Map<number, CoinOrder>;
  private giveawayEntries: Map<number, GiveawayEntry>;
  private currentUserId: number;
  private currentOrderId: number;
  private currentGiveawayId: number;

  constructor() {
    this.users = new Map();
    this.coinOrders = new Map();
    this.giveawayEntries = new Map();
    this.currentUserId = 1;
    this.currentOrderId = 1;
    this.currentGiveawayId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createCoinOrder(insertOrder: InsertCoinOrder): Promise<CoinOrder> {
    const id = this.currentOrderId++;
    const order: CoinOrder = {
      ...insertOrder,
      id,
      status: "completed", // Mark as completed since payment was successful
      createdAt: new Date(),
    };
    this.coinOrders.set(id, order);
    return order;
  }

  async getCoinOrder(id: number): Promise<CoinOrder | undefined> {
    return this.coinOrders.get(id);
  }

  async getCoinOrderByTransactionRef(transactionRef: string): Promise<CoinOrder | undefined> {
    return Array.from(this.coinOrders.values()).find(
      (order) => order.transactionRef === transactionRef,
    );
  }

  async updateCoinOrderStatus(id: number, status: string): Promise<CoinOrder | undefined> {
    const order = this.coinOrders.get(id);
    if (order) {
      order.status = status;
      this.coinOrders.set(id, order);
      return order;
    }
    return undefined;
  }

  async createGiveawayEntry(insertEntry: InsertGiveawayEntry): Promise<GiveawayEntry> {
    const id = this.currentGiveawayId++;
    const entry: GiveawayEntry = {
      ...insertEntry,
      id,
      createdAt: new Date(),
    };
    this.giveawayEntries.set(id, entry);
    return entry;
  }

  async getGiveawayEntry(username: string): Promise<GiveawayEntry | undefined> {
    return Array.from(this.giveawayEntries.values()).find(
      (entry) => entry.tiktokUsername === username,
    );
  }

  async getAllGiveawayEntries(): Promise<GiveawayEntry[]> {
    return Array.from(this.giveawayEntries.values());
  }

  async getAllCoinOrders(): Promise<CoinOrder[]> {
    return Array.from(this.coinOrders.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
}

export const storage = new MemStorage();
