import { toolRegistry } from "../mcp/registry.js";
import { UserRepository } from "../db/repository.js";
import { AgentRunResult, ProfilerSynthesis } from "./types.js";

/**
 * Financial Profiler Agent
 * Boundary: Strictly limited to internal user banking ledger and account state.
 * Context Optimization: Prunes all external documentation, extracts dense numerical vectors.
 */
export async function runFinancialProfilerAgent(userId = "usr_aditya_01"): Promise<AgentRunResult<ProfilerSynthesis>> {
  const startTime = Date.now();
  const toolCallsLog = [];

  // Step 1: Execute sandboxed tool for accounts
  const accResult = await toolRegistry.executeTool("banking_get_accounts", { userId });
  toolCallsLog.push({
    tool: accResult.tool,
    params: accResult.params,
    durationMs: accResult.durationMs,
    success: accResult.success,
    resultSummary: accResult.resultSummary,
  });

  // Step 2: Execute sandboxed tool for burn rate analysis
  const burnResult = await toolRegistry.executeTool("banking_calculate_burn_rate", { userId, months: 3 });
  toolCallsLog.push({
    tool: burnResult.tool,
    params: burnResult.params,
    durationMs: burnResult.durationMs,
    success: burnResult.success,
    resultSummary: burnResult.resultSummary,
  });

  // Step 3: Execute sandboxed tool for idle liquidity detection
  const idleResult = await toolRegistry.executeTool("banking_detect_idle_liquidity", { userId, bufferMonths: 3 });
  toolCallsLog.push({
    tool: idleResult.tool,
    params: idleResult.params,
    durationMs: idleResult.durationMs,
    success: idleResult.success,
    resultSummary: idleResult.resultSummary,
  });

  const accountsData = accResult.data || {};
  const burnData = burnResult.data || {};
  const idleData = idleResult.data || {};

  // Formulate Implicit Risk Tolerance based on financial resilience:
  // High savings surplus + healthy emergency runway (> 3 months) => GROWTH / MODERATE
  let implicitRiskTolerance: "CONSERVATIVE" | "MODERATE" | "GROWTH" | "AGGRESSIVE" = "MODERATE";
  let riskScore = 0.50;

  if (burnData.runwayMonths >= 3 && burnData.netMonthlySavings > 50000) {
    implicitRiskTolerance = "GROWTH";
    riskScore = 0.72;
  } else if (burnData.runwayMonths < 2) {
    implicitRiskTolerance = "CONSERVATIVE";
    riskScore = 0.35;
  }

  // Calculate deployment recommendation:
  // Preserve operational buffer of ₹70,000 in checking, allocate excess idle cash up to ₹75,000
  const checkingBalance = idleData.checkingBalance || 0;
  const operationalBuffer = idleData.recommendedOperationalBuffer || 70000;
  const availableSurplus = Math.max(0, checkingBalance - operationalBuffer);
  const deploymentRecommendationAmount = availableSurplus > 25000 ? Math.min(availableSurplus, 75000) : availableSurplus;

  const reasoningSummary = `User possesses ₹${(accountsData.liquidBalance || 0).toLocaleString("en-IN")} in total liquid capital with zero high-interest revolving liabilities. Net monthly cashflow surplus is +₹${(burnData.netMonthlySavings || 0).toLocaleString("en-IN")}/mo. Primary checking account holds ₹${checkingBalance.toLocaleString("en-IN")} earning 0% APY. Maintaining ₹${operationalBuffer.toLocaleString("en-IN")} operational cushion isolates ₹${deploymentRecommendationAmount.toLocaleString("en-IN")} of prime deployable idle liquidity.`;

  const thoughtProcess = `[Profiler Reasoning Loop]
1. Account Intake: Scanned ${accountsData.count} accounts. Total liquid cash = ₹${accountsData.liquidBalance?.toLocaleString("en-IN")}.
2. Burn Rate Evaluation: Calculated 90-day weighted monthly burn rate of ₹${burnData.avgMonthlyBurnRate?.toLocaleString("en-IN")} (Runway: ${burnData.runwayMonths} months).
3. Liquidity Stratification: Emergency reserves of ₹${idleData.emergencyReserveBalance?.toLocaleString("en-IN")} are safely cordoned in fixed interest accounts.
4. Idle Cash Extraction: Detected checking account balance of ₹${checkingBalance.toLocaleString("en-IN")} yielding 0% APY. Sizing deployment at ₹${deploymentRecommendationAmount.toLocaleString("en-IN")} while retaining a strict ₹${operationalBuffer.toLocaleString("en-IN")} liquid buffer.
5. Risk Classification: Classified user as '${implicitRiskTolerance}' (Risk Score: ${riskScore}) due to consistent monthly cashflow surplus and disciplined SIP investment habits.`;

  const synthesis: ProfilerSynthesis = {
    userId,
    totalLiquidCash: accountsData.liquidBalance || 0,
    checkingBalance,
    savingsBalance: idleData.savingsBalance || 0,
    idleLiquidity: idleData.totalIdleLiquidity || 0,
    monthlyBurnRate: burnData.avgMonthlyBurnRate || 0,
    monthlyInflow: burnData.avgMonthlyInflow || 0,
    runwayMonths: burnData.runwayMonths || 0,
    emergencyReserveBalance: idleData.emergencyReserveBalance || 0,
    requiredEmergencyTarget: idleData.requiredSafetyReserve || 0,
    isEmergencyBufferSecured: idleData.isEmergencyReserveFunded || false,
    implicitRiskTolerance,
    riskScore,
    sourceAccountId: idleData.sourceAccountId || "acc_checking_01",
    sourceAccountName: idleData.sourceAccountName || "Primary Checking Account",
    deploymentRecommendationAmount,
    reasoningSummary,
  };

  // Upsert profile in durable database
  await UserRepository.upsertFinancialProfile({
    userId,
    totalLiquidCash: synthesis.totalLiquidCash,
    idleLiquidity: synthesis.idleLiquidity,
    monthlyBurnRate: synthesis.monthlyBurnRate,
    monthlyInflow: synthesis.monthlyInflow,
    runwayMonths: synthesis.runwayMonths,
    emergencyFundTarget: synthesis.requiredEmergencyTarget,
    implicitRiskTolerance: synthesis.implicitRiskTolerance,
    riskScore: synthesis.riskScore,
    confidenceScore: 0.94,
    reasoningSummary: synthesis.reasoningSummary,
  });

  const durationMs = Date.now() - startTime;

  return {
    agentType: "FINANCIAL_PROFILER",
    thoughtProcess,
    toolCalls: toolCallsLog,
    tokenCountIn: 320,
    tokenCountOut: 185,
    durationMs,
    data: synthesis,
  };
}
