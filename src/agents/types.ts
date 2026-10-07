export interface ProfilerSynthesis {
  userId: string;
  totalLiquidCash: number;
  checkingBalance: number;
  savingsBalance: number;
  idleLiquidity: number;
  monthlyBurnRate: number;
  monthlyInflow: number;
  runwayMonths: number;
  emergencyReserveBalance: number;
  requiredEmergencyTarget: number;
  isEmergencyBufferSecured: boolean;
  implicitRiskTolerance: "CONSERVATIVE" | "MODERATE" | "GROWTH" | "AGGRESSIVE";
  riskScore: number;
  sourceAccountId: string;
  sourceAccountName: string;
  deploymentRecommendationAmount: number;
  reasoningSummary: string;
}

export interface MarketSynthesis {
  timestamp: string;
  macroRegime: string;
  policyRepoRate: number;
  headlineInflation: number;
  realYieldSpread: number;
  sentimentScore: number;
  matchedVehicles: Array<{
    id: string;
    name: string;
    category: string;
    riskRating: string;
    expectedAnnualYield: number;
    savingsSpread: number;
    recommendedHorizon: string;
    liquidityLockup: string;
    fitRationale: string;
  }>;
  primaryOpportunity: {
    id: string;
    name: string;
    category: string;
    expectedAnnualYield: number;
    savingsSpread: number;
    fitRationale: string;
  };
}

export interface ExplainabilityFactor {
  factor: string;
  weight: number;
  score: number;
  explanation: string;
}

export interface StrategySynthesis {
  strategyId: string;
  userId: string;
  title: string;
  description: string;
  recommendedAction: string;
  sourceAccountId: string;
  targetInstrument: string;
  allocationAmount: number;
  expectedAlphaYield: number;
  explainabilityScore: number;
  explainabilityFactors: ExplainabilityFactor[];
  executionPayload: {
    sourceAccountId: string;
    sourceAccountName: string;
    allocationAmount: number;
    targetInstrument: string;
    targetCategory: string;
    expectedApy: number;
    benchmarkApy: number;
    alphaSpread: number;
    liquidityBufferRemaining: number;
    rebalanceFrequency: string;
    riskProfileMatch: string;
    executionTimestamp: string;
  };
}

export interface AgentRunResult<T> {
  agentType: "FINANCIAL_PROFILER" | "MARKET_INTELLIGENCE" | "STRATEGY_SYNTHESIZER";
  thoughtProcess: string;
  toolCalls: Array<{
    tool: string;
    params: Record<string, any>;
    durationMs: number;
    success: boolean;
    resultSummary?: string;
  }>;
  tokenCountIn: number;
  tokenCountOut: number;
  durationMs: number;
  data: T;
}
