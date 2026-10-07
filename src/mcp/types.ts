import { z } from "zod";

// MCP JSON-RPC 2.0 Protocol Types
export interface McpRequest {
  jsonrpc: "2.0";
  id: string | number;
  method: string;
  params?: Record<string, any>;
}

export interface McpResponse {
  jsonrpc: "2.0";
  id: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export interface McpToolDefinition {
  name: string;
  description: string;
  category: "core-banking" | "market-intelligence" | "strategy";
  inputSchema: {
    type: "object";
    properties: Record<string, any>;
    required?: string[];
  };
  handler: (params: any) => Promise<any>;
}

export interface ToolExecutionResult {
  tool: string;
  params: Record<string, any>;
  durationMs: number;
  success: boolean;
  data?: any;
  error?: string;
  resultSummary: string;
}
