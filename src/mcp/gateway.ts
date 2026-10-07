import { Router, Request, Response } from "express";
import { toolRegistry } from "./registry.js";
import { McpRequest, McpResponse } from "./types.js";

export const mcpRouter = Router();

/**
 * MCP Protocol Endpoint (JSON-RPC 2.0)
 * Compliant with Anthropic's Model Context Protocol specification
 */
mcpRouter.post("/", async (req: Request, res: Response): Promise<void> => {
  const body = req.body as McpRequest;

  if (!body || body.jsonrpc !== "2.0") {
    res.status(400).json({
      jsonrpc: "2.0",
      id: body?.id ?? null,
      error: { code: -32600, message: "Invalid Request: Must be JSON-RPC 2.0" },
    });
    return;
  }

  const { id, method, params } = body;

  try {
    switch (method) {
      case "tools/list": {
        const tools = toolRegistry.listTools();
        const mcpTools = tools.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema,
        }));

        res.json({
          jsonrpc: "2.0",
          id,
          result: { tools: mcpTools },
        });
        return;
      }

      case "tools/call": {
        const toolName = params?.name;
        const toolArguments = params?.arguments || {};

        if (!toolName) {
          res.status(400).json({
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: "Missing tool name in params" },
          });
          return;
        }

        const execution = await toolRegistry.executeTool(toolName, toolArguments);

        if (!execution.success) {
          res.json({
            jsonrpc: "2.0",
            id,
            error: { code: -32000, message: execution.error || "Tool execution failed" },
          });
          return;
        }

        // Return standard MCP content payload
        res.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(execution.data),
              },
            ],
            isError: false,
            durationMs: execution.durationMs,
          },
        });
        return;
      }

      default: {
        res.status(404).json({
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method '${method}' not implemented` },
        });
        return;
      }
    }
  } catch (error: any) {
    res.status(500).json({
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: "Internal MCP error", data: error.message },
    });
  }
});

/**
 * REST Convenience Endpoints for MCP Gateway
 */

// List all tools with their metadata and category
mcpRouter.get("/tools", (req: Request, res: Response) => {
  const category = req.query.category as string | undefined;
  const tools = toolRegistry.listTools(category);

  res.json({
    gateway: "Model Context Protocol Gateway",
    version: "2024-11-05",
    activeToolCount: tools.length,
    tools: tools.map((t) => ({
      name: t.name,
      category: t.category,
      description: t.description,
      inputSchema: t.inputSchema,
    })),
  });
});

// Direct sandboxed tool execution for developers / UI testing
mcpRouter.post("/invoke", async (req: Request, res: Response) => {
  const { tool, params } = req.body;

  if (!tool) {
    res.status(400).json({ error: "Tool name is required" });
    return;
  }

  const result = await toolRegistry.executeTool(tool, params || {});
  res.json(result);
});
