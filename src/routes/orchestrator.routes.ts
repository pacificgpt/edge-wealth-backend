import { Router, Request, Response } from "express";
import { executeMultiAgentCycle } from "../agents/orchestrator.js";

export const orchestratorRouter = Router();

// Run the full multi-agent orchestration cycle
orchestratorRouter.post("/run", async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.body.userId as string) || "usr_aditya_01";
    const result = await executeMultiAgentCycle(userId);

    res.json({
      success: true,
      message: "Multi-agent autonomous strategy cycle executed successfully",
      ...result,
    });
  } catch (error: any) {
    console.error("[Orchestrator Route Error]", error);
    res.status(500).json({
      success: false,
      error: "Multi-agent cycle failed",
      details: error.message,
    });
  }
});

// Orchestrator readiness status
orchestratorRouter.get("/status", (req: Request, res: Response) => {
  res.json({
    status: "READY",
    agents: [
      { name: "Financial Profiler Agent", contextBoundary: "INTERNAL_USER_DATA_ONLY", status: "IDLE" },
      { name: "Market Intelligence Agent", contextBoundary: "EXTERNAL_MACRO_FEEDS_ONLY", status: "IDLE" },
      { name: "Execution Strategy Synthesizer", contextBoundary: "CROSS_SYNTHESIS_DETERMINISTIC", status: "IDLE" },
    ],
    mcpGateway: "CONNECTED",
    explainabilityEngine: "DETERMINISTIC_4_VECTOR_QUANT",
  });
});
