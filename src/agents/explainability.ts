import { ExplainabilityFactor } from "./types.js";

interface ExplainabilityInput {
  remainingChecking: number;
  targetBuffer: number;
  currentApy: number;
  targetApy: number;
  policyRepoRate: number;
  inflation: number;
  userRiskTolerance: string;
  assetRiskTier: string;
}

export interface ExplainabilityEvaluation {
  score: number; // 0.00 to 1.00
  factors: ExplainabilityFactor[];
}

/**
 * Deterministic Explainability Scoring Engine
 * Computes an objective, audit-proof quantitative explainability score
 * across 4 weighted risk-return vectors.
 */
export function calculateExplainabilityScore(input: ExplainabilityInput): ExplainabilityEvaluation {
  const {
    remainingChecking,
    targetBuffer,
    currentApy,
    targetApy,
    policyRepoRate,
    inflation,
    userRiskTolerance,
    assetRiskTier,
  } = input;

  // 1. Liquidity Safety Margin (Weight: 35%)
  const bufferRatio = targetBuffer > 0 ? remainingChecking / targetBuffer : 1.0;
  const safetyScore = Math.min(1.0, Math.max(0.0, parseFloat(bufferRatio.toFixed(2))));
  const safetyFactor: ExplainabilityFactor = {
    factor: "Liquidity Safety Margin",
    weight: 0.35,
    score: safetyScore,
    explanation: `Retains ₹${remainingChecking.toLocaleString("en-IN")} operational liquidity (target buffer: ₹${targetBuffer.toLocaleString("en-IN")})`,
  };

  // 2. Opportunity Cost Alpha Gap (Weight: 30%)
  const spread = Math.max(0, targetApy - currentApy);
  const spreadScore = Math.min(1.0, Math.max(0.4, parseFloat((spread / 15.0).toFixed(2))));
  const alphaFactor: ExplainabilityFactor = {
    factor: "Opportunity Cost Gap",
    weight: 0.30,
    score: spreadScore,
    explanation: `Yield enhancement spread of +${spread.toFixed(1)}% APY over baseline ${currentApy}% cash yield`,
  };

  // 3. Macro Regime Alignment (Weight: 20%)
  const realSpread = policyRepoRate - inflation;
  const macroScore = realSpread > 1.0 ? 0.90 : 0.75;
  const macroFactor: ExplainabilityFactor = {
    factor: "Macro Rate Cycle Alignment",
    weight: 0.20,
    score: macroScore,
    explanation: `Positive real interest spread (+${realSpread.toFixed(2)}%) under ${policyRepoRate}% central bank repo stance`,
  };

  // 4. Behavioral Risk Profile Match (Weight: 15%)
  let riskMatchScore = 0.80;
  if (userRiskTolerance === assetRiskTier) {
    riskMatchScore = 0.95;
  } else if (
    (userRiskTolerance === "GROWTH" && assetRiskTier === "MODERATE") ||
    (userRiskTolerance === "MODERATE" && assetRiskTier === "GROWTH")
  ) {
    riskMatchScore = 0.90;
  }
  const riskFactor: ExplainabilityFactor = {
    factor: "Behavioral Risk Alignment",
    weight: 0.15,
    score: riskMatchScore,
    explanation: `Direct fit between investor's implicit ${userRiskTolerance} profile and ${assetRiskTier} asset volatility profile`,
  };

  const factors = [safetyFactor, alphaFactor, macroFactor, riskFactor];
  const totalScore = factors.reduce((sum, f) => sum + f.weight * f.score, 0);

  return {
    score: parseFloat(totalScore.toFixed(2)),
    factors,
  };
}
