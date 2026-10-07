import { Router, Request, Response } from "express";
import { UserRepository } from "../db/repository.js";

export const userRouter = Router();

// Get full financial profile & accounts for user
userRouter.get("/profile", async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || "usr_aditya_01";
    const user = await UserRepository.getUser(userId);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const accounts = await UserRepository.getAccounts(userId);
    const profile = await UserRepository.getFinancialProfile(userId);
    const recentTransactions = await UserRepository.getTransactions(userId, 10);

    const totalNetWorth = accounts.reduce((acc, a) => acc + a.balance, 0);
    const totalLiquid = accounts
      .filter((a) => a.type === "CHECKING" || a.type === "SAVINGS")
      .reduce((acc, a) => acc + a.balance, 0);

    res.json({
      user,
      accounts,
      profile,
      summary: {
        totalNetWorth,
        totalLiquid,
        idleLiquidity: profile?.idleLiquidity || 0,
        monthlyBurnRate: profile?.monthlyBurnRate || 0,
        runwayMonths: profile?.runwayMonths || 0,
        riskScore: profile?.riskScore || 0.5,
        implicitRiskTolerance: profile?.implicitRiskTolerance || "MODERATE",
      },
      recentTransactions,
    });
  } catch (error: any) {
    console.error("[User API Error]", error);
    res.status(500).json({ error: "Failed to fetch user financial profile", details: error.message });
  }
});

// Get user accounts
userRouter.get("/accounts", async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || "usr_aditya_01";
    const accounts = await UserRepository.getAccounts(userId);
    res.json({ accounts });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch accounts", details: error.message });
  }
});

// Get transaction ledger
userRouter.get("/transactions", async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || "usr_aditya_01";
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const transactions = await UserRepository.getTransactions(userId, limit);
    res.json({ transactions, count: transactions.length });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch transactions", details: error.message });
  }
});
