import {
  UserModel,
  AccountModel,
  TransactionModel,
  FinancialProfileModel,
  StrategyModel,
  AgentTelemetryTraceModel,
  UserDecisionModel,
  IUser,
  IAccount,
  ITransaction,
  IFinancialProfile,
  IStrategy,
  IAgentTelemetryTrace,
  IUserDecision,
} from "../models/index.js";

export const UserRepository = {
  async getUser(userId: string): Promise<IUser | null> {
    return UserModel.findOne({ userId }).exec();
  },

  async getAccounts(userId: string): Promise<IAccount[]> {
    return AccountModel.find({ userId }).sort({ type: 1 }).exec();
  },

  async getAccount(accountId: string): Promise<IAccount | null> {
    return AccountModel.findOne({ accountId }).exec();
  },

  async updateAccountBalance(accountId: string, newBalance: number): Promise<void> {
    await AccountModel.updateOne(
      { accountId },
      { $set: { balance: newBalance, updatedAt: new Date() } }
    ).exec();
  },

  async getTransactions(userId: string, limit = 100): Promise<ITransaction[]> {
    return TransactionModel.find({ userId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  },

  async getFinancialProfile(userId: string): Promise<IFinancialProfile | null> {
    return FinancialProfileModel.findOne({ userId }).exec();
  },

  async upsertFinancialProfile(profileData: Partial<IFinancialProfile> & { userId: string }): Promise<IFinancialProfile> {
    return FinancialProfileModel.findOneAndUpdate(
      { userId: profileData.userId },
      { $set: { ...profileData, lastCalculatedAt: new Date() } },
      { upsert: true, returnDocument: 'after' }
    ).exec() as Promise<IFinancialProfile>;
  },
};

export const StrategyRepository = {
  async createStrategy(strategyData: Partial<IStrategy>): Promise<IStrategy> {
    const doc = new StrategyModel(strategyData);
    return doc.save();
  },

  async getLatestStrategy(userId: string): Promise<IStrategy | null> {
    return StrategyModel.findOne({ userId })
      .sort({ createdAt: -1 })
      .exec();
  },

  async getAllStrategies(userId: string): Promise<IStrategy[]> {
    return StrategyModel.find({ userId })
      .sort({ createdAt: -1 })
      .exec();
  },

  async getStrategyById(strategyId: string): Promise<IStrategy | null> {
    return StrategyModel.findOne({ strategyId }).exec();
  },

  async updateStrategyStatus(
    strategyId: string,
    status: IStrategy["status"],
    executedAt?: Date | null
  ): Promise<void> {
    await StrategyModel.updateOne(
      { strategyId },
      { $set: { status, executedAt: executedAt || null } }
    ).exec();
  },

  async recordDecision(decisionData: Partial<IUserDecision>): Promise<IUserDecision> {
    const doc = new UserDecisionModel(decisionData);
    return doc.save();
  },

  async getUserDecisions(userId: string): Promise<IUserDecision[]> {
    return UserDecisionModel.find({ userId })
      .sort({ timestamp: -1 })
      .exec();
  },
};

export const TelemetryRepository = {
  async logTrace(traceData: Partial<IAgentTelemetryTrace>): Promise<IAgentTelemetryTrace> {
    const doc = new AgentTelemetryTraceModel(traceData);
    return doc.save();
  },

  async getTraces(limit = 50): Promise<IAgentTelemetryTrace[]> {
    return AgentTelemetryTraceModel.find()
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  },

  async getTracesBySession(sessionId: string): Promise<IAgentTelemetryTrace[]> {
    return AgentTelemetryTraceModel.find({ sessionId })
      .sort({ timestamp: 1 })
      .exec();
  },
};
