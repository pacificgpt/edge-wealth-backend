import { v4 as uuidv4 } from "uuid";
import { connectDB } from "./connection.js";
import {
  UserModel,
  AccountModel,
  TransactionModel,
  FinancialProfileModel,
  StrategyModel,
  AgentTelemetryTraceModel,
} from "../models/index.js";

export async function clearDatabase(): Promise<void> {
  await UserModel.deleteMany({});
  await AccountModel.deleteMany({});
  await TransactionModel.deleteMany({});
  await FinancialProfileModel.deleteMany({});
  await StrategyModel.deleteMany({});
  await AgentTelemetryTraceModel.deleteMany({});
}

export async function resetDatabase(): Promise<void> {
  console.log("[MongoDB Seed] Resetting database to initial pristine state...");
  await clearDatabase();
  await seedDatabase(true);
}

export async function seedDatabase(force = false): Promise<void> {
  const existingUsers = await UserModel.countDocuments();
  if (existingUsers > 0 && !force) {
    console.log("[MongoDB Seed] Database already contains records. Skipping seed.");
    return;
  }

  console.log("[MongoDB Seed] Seeding realistic retail wealth management data...");

  const userId = "usr_aditya_01";
  const now = new Date();

  // 1. Create User
  await UserModel.create({
    userId,
    name: "Aditya Sharma",
    email: "aditya.sharma@edgewealth.ai",
    currency: "INR",
    kycStatus: "VERIFIED",
    baseRiskAppetite: "MODERATE",
    createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
  });

  // 2. Create Accounts
  await AccountModel.insertMany([
    {
      accountId: "acc_checking_01",
      userId,
      accountNumber: "HDFC-****4921",
      name: "HDFC Salary Current/Checking",
      type: "CHECKING",
      balance: 145000.0, // 0% APY idle cash
      currency: "INR",
      apy: 0.0,
      institution: "HDFC Bank",
      updatedAt: now,
    },
    {
      accountId: "acc_savings_01",
      userId,
      accountNumber: "ICICI-****8823",
      name: "ICICI Classic Savings",
      type: "SAVINGS",
      balance: 210000.0, // Low yield
      currency: "INR",
      apy: 2.75,
      institution: "ICICI Bank",
      updatedAt: now,
    },
    {
      accountId: "acc_emergency_01",
      userId,
      accountNumber: "SBI-****1092",
      name: "SBI Fixed Reserve (Emergency Buffer)",
      type: "EMERGENCY_FUND",
      balance: 250000.0, // Safe 3-month buffer
      currency: "INR",
      apy: 6.8,
      institution: "State Bank of India",
      updatedAt: now,
    },
    {
      accountId: "acc_brokerage_01",
      userId,
      accountNumber: "ZERODHA-****3410",
      name: "Zerodha Wealth Portfolio",
      type: "MUTUAL_FUND",
      balance: 480000.0,
      currency: "INR",
      apy: 12.5,
      institution: "Zerodha Broking",
      updatedAt: now,
    },
  ]);

  // 3. Generate 90 Days of Detailed Transaction Ledger
  const transactions = [];
  for (let monthOffset = 2; monthOffset >= 0; monthOffset--) {
    const baseDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);

    // 1st of month: Salary Inflow
    transactions.push({
      transactionId: uuidv4(),
      accountId: "acc_checking_01",
      userId,
      amount: 185000.0,
      category: "SALARY",
      description: "Direct Deposit - TechCorp Systems Payroll",
      isRecurring: true,
      timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), 1, 9, 30),
    });

    // 4th of month: Rent
    transactions.push({
      transactionId: uuidv4(),
      accountId: "acc_checking_01",
      userId,
      amount: -45000.0,
      category: "HOUSING",
      description: "Apartment Rent - Wire Transfer",
      isRecurring: true,
      timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), 4, 11, 15),
    });

    // 7th of month: Utilities & Broadband
    transactions.push({
      transactionId: uuidv4(),
      accountId: "acc_checking_01",
      userId,
      amount: -6800.0,
      category: "UTILITIES",
      description: "Electricity & Fiber Internet Auto-Debit",
      isRecurring: true,
      timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), 7, 14, 20),
    });

    // 10th of month: SIP Auto-investment
    transactions.push({
      transactionId: uuidv4(),
      accountId: "acc_checking_01",
      userId,
      amount: -25000.0,
      category: "INVESTMENT",
      description: "Nifty 50 Index Fund Monthly SIP",
      isRecurring: true,
      timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), 10, 10, 0),
    });

    // Weekly Groceries
    for (let week = 1; week <= 4; week++) {
      transactions.push({
        transactionId: uuidv4(),
        accountId: "acc_checking_01",
        userId,
        amount: -(6500 + Math.floor(Math.random() * 1200)),
        category: "GROCERIES",
        description: "Blinkit / Nature's Basket Groceries",
        isRecurring: false,
        timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), week * 7 - 2, 18, 45),
      });

      transactions.push({
        transactionId: uuidv4(),
        accountId: "acc_checking_01",
        userId,
        amount: -(2800 + Math.floor(Math.random() * 2500)),
        category: "DINING",
        description: "Weekend Dining & Entertainment",
        isRecurring: false,
        timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), week * 7, 21, 10),
      });
    }

    // Savings transfer
    transactions.push({
      transactionId: uuidv4(),
      accountId: "acc_checking_01",
      userId,
      amount: -20000.0,
      category: "TRANSFER",
      description: "Transfer to ICICI Savings Account",
      isRecurring: true,
      timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), 18, 16, 0),
    });
    transactions.push({
      transactionId: uuidv4(),
      accountId: "acc_savings_01",
      userId,
      amount: 20000.0,
      category: "TRANSFER",
      description: "Deposit from HDFC Checking Account",
      isRecurring: true,
      timestamp: new Date(baseDate.getFullYear(), baseDate.getMonth(), 18, 16, 0),
    });
  }

  await TransactionModel.insertMany(transactions);

  // 4. Initial Financial Profile
  await FinancialProfileModel.create({
    userId,
    totalLiquidCash: 355000.0,
    idleLiquidity: 145000.0, // Detected idle liquidity
    monthlyBurnRate: 86200.0,
    monthlyInflow: 185000.0,
    runwayMonths: 4.1,
    emergencyFundTarget: 258600.0,
    implicitRiskTolerance: "GROWTH",
    riskScore: 0.72,
    confidenceScore: 0.94,
    reasoningSummary:
      "Consistent net cashflow (+₹98,800/mo). Zero consumer debt. ₹1,45,000 is earning 0% in checking account while an emergency reserve of ₹2,50,000 is already secured in SBI reserve.",
    lastCalculatedAt: now,
  });

  // 5. Initial Investment Strategy
  await StrategyModel.create({
    strategyId: "strat_init_01",
    userId,
    title: "Capital Efficiency Optimization: Deploy ₹75,000 Idle Cash",
    description:
      "Detected ₹1,45,000 idle liquidity in 0% checking account. Allocating ₹75,000 into Nifty Next 50 captures structural upside while leaving a healthy ₹70,000 operational cash cushion.",
    recommendedAction: "SWIPE_TO_DEPLOY_EQUITY_ALPHA",
    sourceAccountId: "acc_checking_01",
    targetInstrument: "Nifty Next 50 Index Fund",
    allocationAmount: 75000.0,
    expectedAlphaYield: 13.8,
    status: "DRAFTED",
    explainabilityScore: 0.91,
    explainabilityFactors: [
      {
        factor: "Liquidity Safety Margin",
        weight: 0.35,
        score: 0.95,
        explanation: "Preserves ₹70,000 emergency liquid buffer in primary checking account",
      },
      {
        factor: "Opportunity Cost Gap",
        weight: 0.30,
        score: 0.92,
        explanation: "Zero yield in checking vs 13.8% projected equity index alpha",
      },
      {
        factor: "Macro Rate Cycle Alignment",
        weight: 0.20,
        score: 0.88,
        explanation: "Favorable policy rate regime fueling domestic capital expenditure",
      },
      {
        factor: "Behavioral Risk Alignment",
        weight: 0.15,
        score: 0.90,
        explanation: "Matches user's existing disciplined monthly SIP behavioral pattern",
      },
    ],
    executionPayload: {
      sourceAccountId: "acc_checking_01",
      sourceAccountName: "HDFC Salary Current/Checking",
      allocationAmount: 75000.0,
      targetInstrument: "Nifty Next 50 Index Fund",
      targetCategory: "EQUITY_INDEX",
      expectedApy: 13.8,
      benchmarkApy: 0.0,
      alphaSpread: 13.8,
      liquidityBufferRemaining: 70000.0,
      rebalanceFrequency: "IMMEDIATE_ONE_TIME",
      riskProfileMatch: "HIGH_CONFIDENCE",
      executionTimestamp: now.toISOString(),
    },
    createdAt: now,
    executedAt: null,
  });

  // 6. Initial Telemetry Trace for Dev/Ops
  await AgentTelemetryTraceModel.create({
    traceId: "trc_init_001",
    sessionId: "sess_initialization",
    agentType: "FINANCIAL_PROFILER",
    thoughtProcess:
      "Analyzing 90-day transaction history. User shows recurring salary of ₹1,85,000 and predictable fixed outflows (Rent ₹45,000, Utilities ₹6,800, SIP ₹25,000). Total checking balance ₹1,45,000 is earning 0% APY. Classified ₹75,000 as prime idle liquidity.",
    toolCalls: [
      {
        tool: "banking_get_account_balances",
        params: { userId: "usr_aditya_01" },
        durationMs: 42,
        success: true,
        resultSummary: "Found 4 accounts, total balance ₹10,85,000",
      },
      {
        tool: "banking_analyze_burn_rate",
        params: { userId: "usr_aditya_01", periodDays: 90 },
        durationMs: 88,
        success: true,
        resultSummary: "Monthly burn rate calculated at ₹86,200",
      },
    ],
    tokenCountIn: 480,
    tokenCountOut: 195,
    durationMs: 310,
    status: "SUCCESS",
    timestamp: now,
  });

  console.log("[MongoDB Seed] Seeding completed successfully!");
}

// Allow direct CLI execution
if (process.argv[1]?.endsWith("seed.ts") || process.argv[1]?.endsWith("seed.js")) {
  connectDB().then(() => seedDatabase()).then(() => process.exit(0)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
