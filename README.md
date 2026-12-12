# EdgeWealth — Backend (Node.js & MongoDB)
### Autonomous Multi-Agent Wealth Management Platform Engine

The core orchestration engine for **EdgeWealth**, implementing a multi-agent hierarchy with the **Model Context Protocol (MCP)**, **MongoDB 8.0.4**, and **Express / TypeScript**.

- **Frontend Repository**: [https://github.com/pacificgpt/edge-wealth-frontend.git](https://github.com/pacificgpt/edge-wealth-frontend.git)

---

## 🏛️ Multi-Agent Architecture

1. **Financial Profiler Agent** (`src/agents/profiler.agent.ts`):
   - Strict Context Boundary: Internal banking ledger only.
   - Calculates monthly burn rate, runway, detects idle liquidity (₹1,45,000 checking cash earning 0%).
2. **Market Intelligence Agent** (`src/agents/market.agent.ts`):
   - Strict Context Boundary: External rate feeds & macro data only.
   - Monitors RBI repo rates (6.50%), real yield spreads (+1.65%), and screens index opportunities (Nifty Next 50 at 14.2% APY).
3. **Execution Strategy Synthesizer** (`src/agents/strategy.agent.ts`):
   - Merges profiler & market intelligence.
   - Evaluates the **Deterministic 4-Vector Explainability Score**.
   - Assembles structured JSON trade payload with strict Blast Radius Limits.

---

## 🛠️ Model Context Protocol (MCP) Gateway

Sandboxed tools compliant with the Anthropic MCP specification (`tools/list`, `tools/call` via JSON-RPC 2.0):
- `banking_get_accounts`
- `banking_get_transactions`
- `banking_calculate_burn_rate`
- `banking_detect_idle_liquidity`
- `market_get_index_quotes`
- `market_get_macro_rates`
- `market_get_fund_opportunities`
- `market_get_financial_news`

---


## 🚀 Running Locally

```bash
npm install
npm run dev
```

To run the automated verification test suite:
```bash
npm test
```
