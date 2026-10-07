import { Router, Request, Response } from "express";
import { TelemetryRepository } from "../db/repository.js";

export const telemetryRouter = Router();

// Get telemetry traces for Developer/Operations dashboard
telemetryRouter.get("/traces", async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
    const traces = await TelemetryRepository.getTraces(limit);
    res.json({ traces });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch telemetry traces", details: error.message });
  }
});

// Telemetry summary metrics
telemetryRouter.get("/summary", async (req: Request, res: Response): Promise<void> => {
  try {
    const traces = await TelemetryRepository.getTraces(100);
    const totalRuns = traces.length;
    const totalTokensIn = traces.reduce((sum, t) => sum + (t.tokenCountIn || 0), 0);
    const totalTokensOut = traces.reduce((sum, t) => sum + (t.tokenCountOut || 0), 0);
    const avgDurationMs = totalRuns > 0 ? Math.round(traces.reduce((sum, t) => sum + (t.durationMs || 0), 0) / totalRuns) : 0;

    res.json({
      totalRuns,
      totalTokensIn,
      totalTokensOut,
      totalTokens: totalTokensIn + totalTokensOut,
      avgDurationMs,
      recentTracesCount: traces.length,
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to fetch telemetry summary", details: error.message });
  }
});
