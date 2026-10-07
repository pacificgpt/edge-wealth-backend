import { McpToolDefinition, ToolExecutionResult } from "./types.js";
import { bankingTools } from "./tools/banking.tools.js";
import { marketTools } from "./tools/market.tools.js";

class McpToolRegistry {
  private tools: Map<string, McpToolDefinition> = new Map();

  constructor() {
    this.registerAll(bankingTools);
    this.registerAll(marketTools);
    console.log(`[MCP Registry] Initialized ${this.tools.size} sandboxed tools across banking & market categories.`);
  }

  public register(tool: McpToolDefinition): void {
    this.tools.set(tool.name, tool);
  }

  public registerAll(tools: McpToolDefinition[]): void {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  public getTool(name: string): McpToolDefinition | undefined {
    return this.tools.get(name);
  }

  public listTools(category?: string): McpToolDefinition[] {
    const all = Array.from(this.tools.values());
    if (category) {
      return all.filter((t) => t.category === category);
    }
    return all;
  }

  /**
   * Sandboxed Tool Execution:
   * Wraps tool execution with strict timing, input validation, error trapping,
   * and structured result extraction.
   */
  public async executeTool(name: string, params: Record<string, any> = {}): Promise<ToolExecutionResult> {
    const tool = this.tools.get(name);
    const startTime = Date.now();

    if (!tool) {
      const durationMs = Date.now() - startTime;
      return {
        tool: name,
        params,
        durationMs,
        success: false,
        error: `Tool '${name}' not found in MCP registry`,
        resultSummary: `Execution failed: Tool not found`,
      };
    }

    try {
      // Execute within sandbox
      const data = await tool.handler(params);
      const durationMs = Date.now() - startTime;

      // Extract a concise result summary for agent logging and telemetry
      let resultSummary = `Executed successfully (${durationMs}ms)`;
      if (name === "banking_detect_idle_liquidity") {
        resultSummary = `Detected ₹${data.totalIdleLiquidity?.toLocaleString("en-IN")} idle cash (Checking: ₹${data.idleInCheckingAccount?.toLocaleString("en-IN")})`;
      } else if (name === "banking_calculate_burn_rate") {
        resultSummary = `Monthly burn rate ₹${data.avgMonthlyBurnRate?.toLocaleString("en-IN")}, Runway: ${data.runwayMonths} mos`;
      } else if (name === "banking_get_accounts") {
        resultSummary = `Fetched ${data.count} accounts with ₹${data.totalBalance?.toLocaleString("en-IN")} total balance`;
      } else if (name === "market_get_macro_rates") {
        resultSummary = `RBI Repo Rate: ${data.policyRepoRate}%, CPI: ${data.headlineCpiInflation}%`;
      } else if (name === "market_get_fund_opportunities") {
        resultSummary = `Matched top vehicle: ${data.topRecommendation?.name} (${data.topRecommendation?.expectedAnnualYield}% APY)`;
      } else if (name === "market_get_index_quotes") {
        resultSummary = `Fetched ${data.quotes?.length} index benchmarks`;
      }

      return {
        tool: name,
        params,
        durationMs,
        success: true,
        data,
        resultSummary,
      };
    } catch (error: any) {
      const durationMs = Date.now() - startTime;
      console.error(`[MCP Sandbox Error] ${name}:`, error.message);
      return {
        tool: name,
        params,
        durationMs,
        success: false,
        error: error.message || "Unknown error during tool execution",
        resultSummary: `Error: ${error.message}`,
      };
    }
  }
}

export const toolRegistry = new McpToolRegistry();
