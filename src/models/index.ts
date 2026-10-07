import mongoose, { Schema, Document } from "mongoose";

// ================= USER =================
export interface IUser extends Document {
  userId: string;
  name: string;
  email: string;
  currency: string;
  kycStatus: string;
  baseRiskAppetite: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
  userId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  currency: { type: String, default: "INR" },
  kycStatus: { type: String, default: "VERIFIED" },
  baseRiskAppetite: { type: String, enum: ['CONSERVATIVE', 'MODERATE', 'AGGRESSIVE'], default: 'MODERATE' },
  createdAt: { type: Date, default: Date.now },
});

// ================= ACCOUNT =================
export interface IAccount extends Document {
  accountId: string;
  userId: string;
  accountNumber: string;
  name: string;
  type: 'CHECKING' | 'SAVINGS' | 'EMERGENCY_FUND' | 'MUTUAL_FUND' | 'BROKERAGE';
  balance: number;
  currency: string;
  apy: number;
  institution: string;
  updatedAt: Date;
}

const AccountSchema = new Schema<IAccount>({
  accountId: { type: String, required: true, unique: true, index: true },
  userId: { type: String, required: true, index: true },
  accountNumber: { type: String, required: true },
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['CHECKING', 'SAVINGS', 'EMERGENCY_FUND', 'MUTUAL_FUND', 'BROKERAGE'],
    required: true,
  },
  balance: { type: Number, required: true, default: 0 },
  currency: { type: String, default: "INR" },
  apy: { type: Number, default: 0 },
  institution: { type: String, required: true },
  updatedAt: { type: Date, default: Date.now },
});

// ================= TRANSACTION =================
export interface ITransaction extends Document {
  transactionId: string;
  accountId: string;
  userId: string;
  amount: number; // positive = inflow, negative = outflow
  category: string;
  description: string;
  isRecurring: boolean;
  timestamp: Date;
}

const TransactionSchema = new Schema<ITransaction>({
  transactionId: { type: String, required: true, unique: true, index: true },
  accountId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true, index: true },
  description: { type: String, required: true },
  isRecurring: { type: Boolean, default: false },
  timestamp: { type: Date, required: true, index: true },
});

// ================= FINANCIAL PROFILE =================
export interface IFinancialProfile extends Document {
  userId: string;
  totalLiquidCash: number;
  idleLiquidity: number;
  monthlyBurnRate: number;
  monthlyInflow: number;
  runwayMonths: number;
  emergencyFundTarget: number;
  implicitRiskTolerance: 'CONSERVATIVE' | 'MODERATE' | 'GROWTH' | 'AGGRESSIVE';
  riskScore: number; // 0.0 to 1.0
  confidenceScore: number;
  reasoningSummary: string;
  lastCalculatedAt: Date;
}

const FinancialProfileSchema = new Schema<IFinancialProfile>({
  userId: { type: String, required: true, unique: true, index: true },
  totalLiquidCash: { type: Number, required: true, default: 0 },
  idleLiquidity: { type: Number, required: true, default: 0 },
  monthlyBurnRate: { type: Number, required: true, default: 0 },
  monthlyInflow: { type: Number, required: true, default: 0 },
  runwayMonths: { type: Number, required: true, default: 0 },
  emergencyFundTarget: { type: Number, required: true, default: 0 },
  implicitRiskTolerance: {
    type: String,
    enum: ['CONSERVATIVE', 'MODERATE', 'GROWTH', 'AGGRESSIVE'],
    default: 'MODERATE',
  },
  riskScore: { type: Number, default: 0.5 },
  confidenceScore: { type: Number, default: 0.9 },
  reasoningSummary: { type: String },
  lastCalculatedAt: { type: Date, default: Date.now },
});

// ================= STRATEGY =================
export interface IExplainabilityFactor {
  factor: string;
  weight: number;
  score: number;
  explanation: string;
}

export interface IStrategy extends Document {
  strategyId: string;
  userId: string;
  title: string;
  description: string;
  recommendedAction: string;
  sourceAccountId: string;
  targetInstrument: string;
  allocationAmount: number;
  expectedAlphaYield: number; // e.g. 13.8%
  status: 'DRAFTED' | 'EXECUTED' | 'DISMISSED' | 'EXPIRED';
  explainabilityScore: number; // Deterministic 0.0 to 1.0
  explainabilityFactors: IExplainabilityFactor[];
  executionPayload: Record<string, any>;
  createdAt: Date;
  executedAt?: Date | null;
}

const StrategySchema = new Schema<IStrategy>({
  strategyId: { type: String, required: true, unique: true, index: true },
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  recommendedAction: { type: String, required: true },
  sourceAccountId: { type: String, required: true },
  targetInstrument: { type: String, required: true },
  allocationAmount: { type: Number, required: true },
  expectedAlphaYield: { type: Number, required: true },
  status: {
    type: String,
    enum: ['DRAFTED', 'EXECUTED', 'DISMISSED', 'EXPIRED'],
    default: 'DRAFTED',
    index: true,
  },
  explainabilityScore: { type: Number, required: true },
  explainabilityFactors: [
    {
      factor: { type: String, required: true },
      weight: { type: Number, required: true },
      score: { type: Number, required: true },
      explanation: { type: String, required: true },
    },
  ],
  executionPayload: { type: Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now },
  executedAt: { type: Date, default: null },
});

// ================= AGENT TELEMETRY TRACE =================
export interface IToolCallRecord {
  tool: string;
  params: Record<string, any>;
  durationMs: number;
  success: boolean;
  resultSummary?: string;
}

export interface IAgentTelemetryTrace extends Document {
  traceId: string;
  sessionId: string;
  agentType: 'FINANCIAL_PROFILER' | 'MARKET_INTELLIGENCE' | 'STRATEGY_SYNTHESIZER';
  thoughtProcess: string;
  toolCalls: IToolCallRecord[];
  tokenCountIn: number;
  tokenCountOut: number;
  durationMs: number;
  status: 'SUCCESS' | 'FAILED';
  timestamp: Date;
}

const AgentTelemetryTraceSchema = new Schema<IAgentTelemetryTrace>({
  traceId: { type: String, required: true, unique: true, index: true },
  sessionId: { type: String, required: true, index: true },
  agentType: {
    type: String,
    enum: ['FINANCIAL_PROFILER', 'MARKET_INTELLIGENCE', 'STRATEGY_SYNTHESIZER'],
    required: true,
  },
  thoughtProcess: { type: String, required: true },
  toolCalls: [
    {
      tool: { type: String, required: true },
      params: { type: Schema.Types.Mixed },
      durationMs: { type: Number, default: 0 },
      success: { type: Boolean, default: true },
      resultSummary: { type: String },
    },
  ],
  tokenCountIn: { type: Number, default: 0 },
  tokenCountOut: { type: Number, default: 0 },
  durationMs: { type: Number, default: 0 },
  status: { type: String, enum: ['SUCCESS', 'FAILED'], default: 'SUCCESS' },
  timestamp: { type: Date, default: Date.now, index: true },
});

// ================= USER DECISION =================
export interface IUserDecision extends Document {
  decisionId: string;
  userId: string;
  strategyId: string;
  action: 'EXECUTED' | 'DISMISSED' | 'POSTPONED';
  feedbackReason?: string;
  timestamp: Date;
}

const UserDecisionSchema = new Schema<IUserDecision>({
  decisionId: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  strategyId: { type: String, required: true, index: true },
  action: { type: String, enum: ['EXECUTED', 'DISMISSED', 'POSTPONED'], required: true },
  feedbackReason: { type: String },
  timestamp: { type: Date, default: Date.now },
});

// Export Mongoose Models
export const UserModel = mongoose.model<IUser>("User", UserSchema);
export const AccountModel = mongoose.model<IAccount>("Account", AccountSchema);
export const TransactionModel = mongoose.model<ITransaction>("Transaction", TransactionSchema);
export const FinancialProfileModel = mongoose.model<IFinancialProfile>("FinancialProfile", FinancialProfileSchema);
export const StrategyModel = mongoose.model<IStrategy>("Strategy", StrategySchema);
export const AgentTelemetryTraceModel = mongoose.model<IAgentTelemetryTrace>("AgentTelemetryTrace", AgentTelemetryTraceSchema);
export const UserDecisionModel = mongoose.model<IUserDecision>("UserDecision", UserDecisionSchema);
