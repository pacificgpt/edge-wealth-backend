import { v4 as uuidv4 } from "uuid";
import { runFinancialProfilerAgent } from "./profiler.agent.js";
import { runMarketIntelligenceAgent } from "./market.agent.js";
import { runExecutionStrategyAgent } from "./strategy.agent.js";
import { TelemetryRepository } from "../db/repository.js";
import { StrategySynthesis } from "./types.js";

export interface OrchestrationCycleResult {
  sessionId: string;
  userId: string;
  timestamp: string;
  totalDurationMs: number;
  totalTokens: number;
  profilerResult: any;
  marketResult: any;
  strategyResult: StrategySynthesis;
  traces: any[];
}

/**
 * Multi-Agent Orchestrator
 * Coordinates the 3 specialized agents in an isolated, sequential pipeline:
 * 1. Financial Profiler Agent (Internal User Data only)
 * 2. Market Intelligence Agent (External Market/Macro Data only)
 * 3. Execution & Strategy Agent (Synthesizer & Deterministic Explainability)
 * Persists all telemetry traces to MongoDB for live developer inspection.
 */
export async function executeMultiAgentCycle(userId = "usr_aditya_01"): Promise<OrchestrationCycleResult> {
  const cycleStartTime = Date.now();
  const sessionId = `sess_${Date.now()}`;
  const traces = [];

  console.log(`[Orchestrator] Starting multi-agent cycle for user ${userId} (Session: ${sessionId})...`);

  // --- Step 1: Financial Profiler Agent ---
  console.log(`[Orchestrator] Dispatching Financial Profiler Agent...`);
  const profilerRun = await runFinancialProfilerAgent(userId);

  const profilerTrace = {
    traceId: `trc_${uuidv4()}`,
    sessionId,
    agentType: profilerRun.agentType,
    thoughtProcess: profilerRun.thoughtProcess,
    toolCalls: profilerRun.toolCalls,
    tokenCountIn: profilerRun.tokenCountIn,
    tokenCountOut: profilerRun.tokenCountOut,
    durationMs: profilerRun.durationMs,
    status: "SUCCESS" as const,
    timestamp: new Date(),
  };
  await TelemetryRepository.logTrace(profilerTrace);
  traces.push(profilerTrace);

  // --- Step 2: Market Intelligence Agent ---
  console.log(`[Orchestrator] Dispatching Market Intelligence Agent...`);
  const marketRun = await runMarketIntelligenceAgent();

  const marketTrace = {
    traceId: `trc_${uuidv4()}`,
    sessionId,
    agentType: marketRun.agentType,
    thoughtProcess: marketRun.thoughtProcess,
    toolCalls: marketRun.toolCalls,
    tokenCountIn: marketRun.tokenCountIn,
    tokenCountOut: marketRun.tokenCountOut,
    durationMs: marketRun.durationMs,
    status: "SUCCESS" as const,
    timestamp: new Date(),
  };
  await TelemetryRepository.logTrace(marketTrace);
  traces.push(marketTrace);

  // --- Step 3: Execution & Strategy Synthesizer Agent ---
  console.log(`[Orchestrator] Dispatching Execution Strategy Synthesizer...`);
  const strategyRun = await runExecutionStrategyAgent(profilerRun.data, marketRun.data);

  const strategyTrace = {
    traceId: `trc_${uuidv4()}`,
    sessionId,
    agentType: strategyRun.agentType,
    thoughtProcess: strategyRun.thoughtProcess,
    toolCalls: strategyRun.toolCalls,
    tokenCountIn: strategyRun.tokenCountIn,
    tokenCountOut: strategyRun.tokenCountOut,
    durationMs: strategyRun.durationMs,
    status: "SUCCESS" as const,
    timestamp: new Date(),
  };
  await TelemetryRepository.logTrace(strategyTrace);
  traces.push(strategyTrace);

  const totalDurationMs = Date.now() - cycleStartTime;
  const totalTokens =
    profilerRun.tokenCountIn +
    profilerRun.tokenCountOut +
    marketRun.tokenCountIn +
    marketRun.tokenCountOut +
    strategyRun.tokenCountIn +
    strategyRun.tokenCountOut;

  console.log(
    `[Orchestrator] Completed multi-agent cycle in ${totalDurationMs}ms (Total tokens: ${totalTokens}). Strategy: ${strategyRun.data.strategyId}`
  );

  return {
    sessionId,
    userId,
    timestamp: new Date().toISOString(),
    totalDurationMs,
    totalTokens,
    profilerResult: profilerRun.data,
    marketResult: marketRun.data,
    strategyResult: strategyRun.data,
    traces,
  };
}
