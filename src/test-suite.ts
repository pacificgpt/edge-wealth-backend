/**
 * Automated End-to-End Verification Suite
 * Tests all 4 phases: State Engine, MCP Gateway, Multi-Agent Orchestrator,
 * Deterministic Explainability, Blast Radius Enforcement, and Frontend Connectivity.
 */

const API_BASE = "http://localhost:4000/api";
const FRONTEND_BASE = "http://localhost:3000";

interface TestReport {
  name: string;
  passed: boolean;
  durationMs: number;
  details?: any;
}

const reports: TestReport[] = [];

async function runTest(name: string, fn: () => Promise<any>) {
  const start = Date.now();
  try {
    const details = await fn();
    const durationMs = Date.now() - start;
    reports.push({ name, passed: true, durationMs, details });
    console.log(`  ✓ [PASS] ${name} (${durationMs}ms)`);
  } catch (err: any) {
    const durationMs = Date.now() - start;
    reports.push({ name, passed: false, durationMs, details: err.message });
    console.error(`  ✗ [FAIL] ${name} (${durationMs}ms):`, err.message);
  }
}

async function startSuite() {
  console.log("==================================================================");
  console.log("🧪 RUNNING COMPREHENSIVE END-TO-END VERIFICATION SUITE");
  console.log("==================================================================\n");

  // 1. Health & Durable State
  await runTest("Phase 1: Backend Health & MongoDB Connection", async () => {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (data.status !== "healthy" || !data.database.connected) {
      throw new Error("Database not connected or status unhealthy");
    }
    return { status: data.status, database: data.database };
  });

  // 2. User Profile & Ledger State
  await runTest("Phase 1: User Financial Profile & 90-Day Transaction Ledger", async () => {
    const res = await fetch(`${API_BASE}/user/profile?userId=usr_aditya_01`);
    const data = await res.json();
    if (!data.user || data.accounts.length < 4) {
      throw new Error("Missing user profile or accounts");
    }
    if (data.summary.totalNetWorth < 1000000) {
      throw new Error("Net worth calculation mismatch");
    }
    return {
      name: data.user.name,
      netWorth: data.summary.totalNetWorth,
      idleCash: data.summary.idleLiquidity,
      burnRate: data.summary.monthlyBurnRate,
      accountsCount: data.accounts.length,
    };
  });

  // 3. MCP Gateway Tool Listing
  await runTest("Phase 2: MCP Gateway Registered Sandboxed Tools (8 Tools)", async () => {
    const res = await fetch(`${API_BASE}/mcp/tools`);
    const data = await res.json();
    if (data.activeToolCount < 8) {
      throw new Error(`Expected at least 8 tools, found ${data.activeToolCount}`);
    }
    const tools = data.tools.map((t: any) => `${t.name} [${t.category}]`);
    return { toolCount: data.activeToolCount, tools };
  });

  // 4. MCP JSON-RPC 2.0 Execution
  await runTest("Phase 2: MCP JSON-RPC 2.0 Tool Sandboxed Invocations", async () => {
    // Call banking tool via JSON-RPC
    const rpc1 = await fetch(`${API_BASE}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "test-rpc-1",
        method: "tools/call",
        params: { name: "banking_detect_idle_liquidity", arguments: { userId: "usr_aditya_01" } },
      }),
    });
    const data1 = await rpc1.json();
    if (data1.error || !data1.result) throw new Error("MCP banking tool call failed");

    // Call market tool via JSON-RPC
    const rpc2 = await fetch(`${API_BASE}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "test-rpc-2",
        method: "tools/call",
        params: { name: "market_get_macro_rates", arguments: { country: "IN" } },
      }),
    });
    const data2 = await rpc2.json();
    if (data2.error || !data2.result) throw new Error("MCP market tool call failed");

    const marketParsed = JSON.parse(data2.result.content[0].text);
    return {
      rpc1Duration: data1.result.durationMs,
      rpc2Duration: data2.result.durationMs,
      policyRepoRate: marketParsed.policyRepoRate,
      headlineCpiInflation: marketParsed.headlineCpiInflation,
    };
  });

  // 5. Multi-Agent Orchestration Cycle
  let generatedStrategyId = "";
  await runTest("Phase 3: Multi-Agent Orchestrator Pipeline (Profiler → Market → Synthesizer)", async () => {
    const res = await fetch(`${API_BASE}/orchestrator/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "usr_aditya_01" }),
    });
    const data = await res.json();
    if (!data.success || !data.strategyResult) {
      throw new Error(data.error || "Orchestration run failed");
    }
    generatedStrategyId = data.strategyResult.strategyId;
    return {
      sessionId: data.sessionId,
      totalDurationMs: data.totalDurationMs,
      totalTokens: data.totalTokens,
      strategyTitle: data.strategyResult.title,
      explainabilityScore: data.strategyResult.explainabilityScore,
      tracesCount: data.traces.length,
    };
  });

  // 6. Deterministic Explainability Engine
  await runTest("Phase 3: Deterministic 4-Vector Explainability Score Engine", async () => {
    const res = await fetch(`${API_BASE}/strategies/latest?userId=usr_aditya_01`);
    const data = await res.json();
    const strat = data.strategy;
    if (!strat || !strat.explainabilityFactors || strat.explainabilityFactors.length !== 4) {
      throw new Error("Missing 4-vector explainability breakdown");
    }
    const factors = strat.explainabilityFactors.map((f: any) => ({
      factor: f.factor,
      weight: `${f.weight * 100}%`,
      score: `${Math.round(f.score * 100)}%`,
    }));
    return {
      compositeScore: strat.explainabilityScore,
      factors,
    };
  });

  // 7. Blast Radius Limits & Human-in-the-Loop Execution
  await runTest("Phase 3/4: Blast Radius Protection & 1-Click Execution Settlement", async () => {
    if (!generatedStrategyId) throw new Error("No generated strategy to execute");

    // Execute trade via HITL endpoint
    const res = await fetch(`${API_BASE}/strategies/${generatedStrategyId}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback: "Automated Verification Suite Swipe Execution" }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || "Trade execution failed");

    // Re-verify that double execution is blocked (Idempotency / Blast Radius)
    const doubleRes = await fetch(`${API_BASE}/strategies/${generatedStrategyId}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback: "Duplicate execution attempt" }),
    });
    if (doubleRes.status !== 400) {
      throw new Error("Blast radius guardrail failed to block duplicate execution");
    }

    return {
      message: data.message,
      allocatedAmount: data.transactionSummary.allocatedAmount,
      remainingChecking: data.transactionSummary.remainingBalance,
      targetInstrument: data.transactionSummary.targetInstrument,
      duplicatePrevented: true,
    };
  });

  // 8. Developer Telemetry Logs Persistence
  await runTest("Phase 4: Developer Telemetry Traces Stream & Tool Inspection", async () => {
    const res = await fetch(`${API_BASE}/telemetry/traces?limit=6`);
    const data = await res.json();
    if (!data.traces || data.traces.length === 0) {
      throw new Error("No telemetry traces found in database");
    }
    const recent = data.traces.slice(0, 3).map((t: any) => ({
      agent: t.agentType,
      durationMs: t.durationMs,
      toolsUsed: t.toolCalls?.length || 0,
    }));
    return { totalTraces: data.traces.length, sample: recent };
  });

  // 9. Frontend Connectivity
  await runTest("Phase 4: Next.js Frontend Application Responsiveness", async () => {
    const res = await fetch(FRONTEND_BASE);
    if (!res.ok || res.status !== 200) {
      throw new Error(`Frontend returned status ${res.status}`);
    }
    return { url: FRONTEND_BASE, status: res.status, ok: true };
  });

  // Summary
  console.log("\n==================================================================");
  const total = reports.length;
  const passed = reports.filter((r) => r.passed).length;
  const failed = reports.filter((r) => !r.passed).length;
  console.log(`🏁 TEST SUITE COMPLETED: ${passed}/${total} PASSED (${failed} failed)`);
  console.log("==================================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

startSuite();
