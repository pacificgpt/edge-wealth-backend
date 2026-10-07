import express from "express";
import cors from "cors";
import { CONFIG } from "./config.js";
import { connectDB } from "./db/connection.js";
import { seedDatabase } from "./db/seed.js";
import { userRouter } from "./routes/user.routes.js";
import { strategyRouter } from "./routes/strategy.routes.js";
import { telemetryRouter } from "./routes/telemetry.routes.js";
import { healthRouter } from "./routes/health.routes.js";

import { mcpRouter } from "./mcp/gateway.js";
import { orchestratorRouter } from "./routes/orchestrator.routes.js";

const app = express();

// Middleware
app.use(cors({
  origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
  credentials: true,
}));
app.use(express.json());

// Routes
app.use("/api/health", healthRouter);
app.use("/api/user", userRouter);
app.use("/api/strategies", strategyRouter);
app.use("/api/telemetry", telemetryRouter);
app.use("/api/mcp", mcpRouter);
app.use("/api/orchestrator", orchestratorRouter);

// Start server after connecting to MongoDB
async function startServer() {
  try {
    await connectDB();
    await seedDatabase();

    const server = app.listen(CONFIG.PORT, () => {
      console.log(`=======================================================`);
      console.log(`🚀 EdgeWealth Backend running on port ${CONFIG.PORT}`);
      console.log(`🗄️ Database: MongoDB (${CONFIG.MONGODB_URI})`);
      console.log(`📡 Health Check: http://localhost:${CONFIG.PORT}/api/health`);
      console.log(`👤 User Profile: http://localhost:${CONFIG.PORT}/api/user/profile`);
      console.log(`📊 Strategy Hub: http://localhost:${CONFIG.PORT}/api/strategies/latest`);
      console.log(`🔍 Telemetry Trace: http://localhost:${CONFIG.PORT}/api/telemetry/traces`);
      console.log(`=======================================================`);
    });

    return server;
  } catch (error) {
    console.error("[Startup Error] Failed to connect or seed database:", error);
    process.exit(1);
  }
}

startServer();

export { app };
