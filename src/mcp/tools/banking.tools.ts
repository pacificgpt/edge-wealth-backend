import { z } from "zod";
import { UserRepository } from "../../db/repository.js";
import { McpToolDefinition } from "../types.js";

// Input validation schemas using Zod
const GetAccountsSchema = z.object({
  userId: z.string().default("usr_aditya_01"),
});

const GetTransactionsSchema = z.object({
  userId: z.string().default("usr_aditya_01"),
  limit: z.number().min(1).max(100).default(30),
  category: z.string().optional(),
});

const CalculateBurnRateSchema = z.object({
  userId: z.string().default("usr_aditya_01"),
  months: z.number().min(1).max(12).default(3),
});

const DetectIdleLiquiditySchema = z.object({
  userId: z.string().default("usr_aditya_01"),
  bufferMonths: z.number().min(1).max(12).default(3),
});

export const bankingTools: McpToolDefinition[] = [
  {
    name: "banking_get_accounts",
    description: "Fetch all connected bank and investment accounts, their types, balances, and current APY yields.",
    category: "core-banking",
    inputSchema: {
      type: "object",
      properties: {
        userId: { type: "string", description: "Unique identifier of the banking user" },
      },
      required: ["userId"],
    },
    handler: async (params) => {
      const valid = GetAccountsSchema.parse(params);
      const accounts = await UserRepository.getAccounts(valid.userId);

      // Context Window Optimization: Prune internal IDs and return dense summary
      const sanitized = accounts.map((a) => ({
        accountId: a.accountId,
        institution: a.institution,
        name: a.name,
        type: a.type,
        balance: a.balance,
        currency: a.currency,
        apy: a.apy,
      }));

      const totalBalance = sanitized.reduce((sum, a) => sum + a.balance, 0);
      const liquidBalance = sanitized
        .filter((a) => a.type === "CHECKING" || a.type === "SAVINGS")
        .reduce((sum, a) => sum + a.balance, 0);

      return {
        count: sanitized.length,
        totalBalance,
        liquidBalance,
        accounts: sanitized,
      };
    },
  },

  {
    name: "banking_get_transactions",
    description: "Fetch user transaction ledger with category breakdown and recurring bill markers.",
    category: "core-banking",
    inputSchema: {
      type: "object",
      properties: {
        userId: { type: "string", description: "Unique identifier of the banking user" },
        limit: { type: "number", description: "Max transactions to retrieve (default: 30)" },
        category: { type: "string", description: "Filter by category (e.g. SALARY, HOUSING, GROCERIES)" },
      },
      required: ["userId"],
    },
    handler: async (params) => {
      const valid = GetTransactionsSchema.parse(params);
      let txs = await UserRepository.getTransactions(valid.userId, valid.limit);

      if (valid.category) {
        txs = txs.filter((t) => t.category.toUpperCase() === valid.category?.toUpperCase());
      }

      // Context Window Optimization: Strip raw metadata, keep essential economic attributes
      const pruned = txs.map((t) => ({
        id: t.transactionId,
        date: t.timestamp.toISOString().split("T")[0],
        category: t.category,
        amount: t.amount,
        recurring: t.isRecurring,
        desc: t.description,
      }));

      return {
        count: pruned.length,
        transactions: pruned,
      };
    },
  },

  {
    name: "banking_calculate_burn_rate",
    description: "Calculate monthly burn rate, recurring fixed expenses vs discretionary spend, and safety runway.",
    category: "core-banking",
    inputSchema: {
      type: "object",
      properties: {
        userId: { type: "string", description: "Unique identifier of the banking user" },
        months: { type: "number", description: "Number of historical months to analyze (default: 3)" },
      },
      required: ["userId"],
    },
    handler: async (params) => {
      const valid = CalculateBurnRateSchema.parse(params);
      const txs = await UserRepository.getTransactions(valid.userId, 200);
      const accounts = await UserRepository.getAccounts(valid.userId);

      const liquidCash = accounts
        .filter((a) => a.type === "CHECKING" || a.type === "SAVINGS")
        .reduce((sum, a) => sum + a.balance, 0);

      // Aggregate inflows and outflows
      let totalInflows = 0;
      let fixedOutflows = 0;
      let discretionaryOutflows = 0;
      let sipOutflows = 0;

      for (const t of txs) {
        if (t.amount > 0) {
          totalInflows += t.amount;
        } else {
          const abs = Math.abs(t.amount);
          if (t.category === "INVESTMENT") {
            sipOutflows += abs;
          } else if (t.isRecurring || t.category === "HOUSING" || t.category === "UTILITIES") {
            fixedOutflows += abs;
          } else {
            discretionaryOutflows += abs;
          }
        }
      }

      const m = Math.max(1, valid.months);
      const avgMonthlyInflow = Math.round(totalInflows / m);
      const avgFixedBurn = Math.round(fixedOutflows / m);
      const avgDiscretionary = Math.round(discretionaryOutflows / m);
      const avgMonthlyBurnRate = avgFixedBurn + avgDiscretionary;
      const runwayMonths = avgMonthlyBurnRate > 0 ? parseFloat((liquidCash / avgMonthlyBurnRate).toFixed(1)) : 999;
      const netMonthlySavings = avgMonthlyInflow - avgMonthlyBurnRate - Math.round(sipOutflows / m);

      return {
        liquidCash,
        avgMonthlyInflow,
        avgMonthlyBurnRate,
        fixedCommitments: avgFixedBurn,
        discretionarySpend: avgDiscretionary,
        regularSipInvestments: Math.round(sipOutflows / m),
        netMonthlySavings,
        runwayMonths,
        safetyStatus: runwayMonths >= 3 ? "HEALTHY" : "DEFICIT_WARNING",
      };
    },
  },

  {
    name: "banking_detect_idle_liquidity",
    description: "Detect excess idle cash sitting in zero/low-yield checking and savings accounts above the required safety reserve.",
    category: "core-banking",
    inputSchema: {
      type: "object",
      properties: {
        userId: { type: "string", description: "Unique identifier of the banking user" },
        bufferMonths: { type: "number", description: "Target safety reserve in months of burn rate (default: 3)" },
      },
      required: ["userId"],
    },
    handler: async (params) => {
      const valid = DetectIdleLiquiditySchema.parse(params);
      const accounts = await UserRepository.getAccounts(valid.userId);
      const txs = await UserRepository.getTransactions(valid.userId, 100);

      // Compute monthly burn rate
      let outflows = 0;
      for (const t of txs) {
        if (t.amount < 0 && t.category !== "INVESTMENT" && t.category !== "TRANSFER") {
          outflows += Math.abs(t.amount);
        }
      }
      const monthlyBurn = Math.max(50000, Math.round(outflows / 3));
      const requiredReserve = monthlyBurn * valid.bufferMonths;

      // Find checking and low-yield savings accounts
      const checking = accounts.find((a) => a.type === "CHECKING");
      const savings = accounts.find((a) => a.type === "SAVINGS");
      const emergency = accounts.find((a) => a.type === "EMERGENCY_FUND");

      const checkingBalance = checking?.balance || 0;
      const savingsBalance = savings?.balance || 0;
      const emergencyBalance = emergency?.balance || 0;
      const totalLiquidCash = checkingBalance + savingsBalance;

      // Emergency reserve buffer is already secured in dedicated emergency fund
      // In the checking account, maintain at least 1 month operational buffer (~₹70,000)
      const operationalBuffer = Math.min(checkingBalance, 70000);
      const idleInChecking = Math.max(0, checkingBalance - operationalBuffer);
      const totalIdleLiquidity = idleInChecking + (savingsBalance > 50000 ? savingsBalance - 50000 : 0);

      return {
        totalLiquidCash,
        checkingBalance,
        savingsBalance,
        emergencyReserveBalance: emergencyBalance,
        monthlyBurnRate: monthlyBurn,
        requiredSafetyReserve: requiredReserve,
        isEmergencyReserveFunded: emergencyBalance >= requiredReserve,
        recommendedOperationalBuffer: operationalBuffer,
        idleInCheckingAccount: idleInChecking,
        totalIdleLiquidity,
        opportunityCostApy: 0.0, // checking yields 0%
        sourceAccountId: checking?.accountId || "acc_checking_01",
        sourceAccountName: checking?.name || "Primary Checking",
        recommendationFlag: idleInChecking >= 25000 ? "ACTIONABLE_SURPLUS_DETECTED" : "OPTIMAL_LIQUIDITY",
      };
    },
  },
];
