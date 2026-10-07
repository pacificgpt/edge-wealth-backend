import { Router, Request, Response } from "express";
import { StrategyRepository, UserRepository } from "../db/repository.js";
import { v4 as uuidv4 } from "uuid";

export const strategyRouter = Router();

// Get the latest drafted or active strategy for user
strategyRouter.get("/latest", async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || "usr_aditya_01";
    const strategy = await StrategyRepository.getLatestStrategy(userId);

    if (!strategy) {
      res.status(404).json({ error: "No strategy found for user" });
      return;
    }

    res.json({ strategy });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch strategy", details: error.message });
  }
});

// Get all historical strategies
strategyRouter.get("/all", async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.query.userId as string) || "usr_aditya_01";
    const strategies = await StrategyRepository.getAllStrategies(userId);
    res.json({ strategies });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch strategies", details: error.message });
  }
});

// Human-in-the-Loop Execution ("Swipe to execute")
// Guardrail: Blast Radius Limit - System requires explicit human authorization
strategyRouter.post("/:id/execute", async (req: Request, res: Response): Promise<void> => {
  try {
    const strategyId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const strategy = await StrategyRepository.getStrategyById(strategyId);

    if (!strategy) {
      res.status(404).json({ error: "Strategy not found" });
      return;
    }

    if (strategy.status === "EXECUTED") {
      res.status(400).json({ error: "Strategy has already been executed" });
      return;
    }

    const sourceAccount = await UserRepository.getAccount(strategy.sourceAccountId);

    if (!sourceAccount) {
      res.status(400).json({ error: "Source funding account not found" });
      return;
    }

    if (sourceAccount.balance < strategy.allocationAmount) {
      res.status(400).json({
        error: "Insufficient funds in source account",
        required: strategy.allocationAmount,
        available: sourceAccount.balance,
      });
      return;
    }

    // Atomic execution simulation
    const newBalance = sourceAccount.balance - strategy.allocationAmount;
    await UserRepository.updateAccountBalance(sourceAccount.accountId, newBalance);

    const executedAt = new Date();
    await StrategyRepository.updateStrategyStatus(strategy.strategyId, "EXECUTED", executedAt);

    // Record decision in cross-session memory
    await StrategyRepository.recordDecision({
      decisionId: uuidv4(),
      userId: strategy.userId,
      strategyId: strategy.strategyId,
      action: "EXECUTED",
      feedbackReason: req.body.feedback || "User confirmed execution via 1-click swipe",
      timestamp: executedAt,
    });

    res.json({
      success: true,
      message: `Successfully executed strategy: Reallocated ₹${strategy.allocationAmount.toLocaleString("en-IN")} to ${strategy.targetInstrument}`,
      strategyId: strategy.strategyId,
      executedAt,
      transactionSummary: {
        sourceAccount: sourceAccount.name,
        remainingBalance: newBalance,
        allocatedAmount: strategy.allocationAmount,
        targetInstrument: strategy.targetInstrument,
        projectedAlphaYield: `${strategy.expectedAlphaYield}%`,
      },
    });
  } catch (error: any) {
    console.error("[Execution Error]", error);
    res.status(500).json({ error: "Failed to execute strategy", details: error.message });
  }
});

// Dismiss strategy
strategyRouter.post("/:id/dismiss", async (req: Request, res: Response): Promise<void> => {
  try {
    const strategyId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const strategy = await StrategyRepository.getStrategyById(strategyId);

    if (!strategy) {
      res.status(404).json({ error: "Strategy not found" });
      return;
    }

    await StrategyRepository.updateStrategyStatus(strategy.strategyId, "DISMISSED");

    await StrategyRepository.recordDecision({
      decisionId: uuidv4(),
      userId: strategy.userId,
      strategyId: strategy.strategyId,
      action: "DISMISSED",
      feedbackReason: req.body.reason || "User opted out of strategy",
      timestamp: new Date(),
    });

    res.json({ success: true, message: "Strategy dismissed" });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to dismiss strategy", details: error.message });
  }
});
