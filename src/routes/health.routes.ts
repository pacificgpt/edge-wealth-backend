import { Router, Request, Response } from "express";
import { isDBConnected } from "../db/connection.js";
import { UserModel, TransactionModel, StrategyModel } from "../models/index.js";
import { resetDatabase } from "../db/seed.js";

export const healthRouter = Router();

healthRouter.post("/reset", async (req: Request, res: Response): Promise<void> => {
  try {
    await resetDatabase();
    res.json({ success: true, message: "Database reseeded to pristine demo state" });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to reset database", details: error.message });
  }
});

healthRouter.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const connected = isDBConnected();
    const userCount = connected ? await UserModel.countDocuments() : 0;
    const txCount = connected ? await TransactionModel.countDocuments() : 0;
    const strategyCount = connected ? await StrategyModel.countDocuments() : 0;

    res.json({
      status: connected ? "healthy" : "degraded",
      service: "EdgeWealth Autonomous Portfolio Core Service",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      database: {
        type: "MongoDB",
        connected,
        users: userCount,
        transactions: txCount,
        strategies: strategyCount,
      },
      uptime: process.uptime(),
    });
  } catch (error: any) {
    res.status(503).json({
      status: "unhealthy",
      error: error.message,
    });
  }
});
