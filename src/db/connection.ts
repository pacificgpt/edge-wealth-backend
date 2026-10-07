import mongoose from "mongoose";
import { CONFIG } from "../config.js";

export async function connectDB(): Promise<void> {
  try {
    mongoose.set("strictQuery", false);
    await mongoose.connect(CONFIG.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected successfully to database at ${CONFIG.MONGODB_URI}`);
  } catch (error: any) {
    console.error("[MongoDB] Connection error:", error.message);
    throw error;
  }
}

export function isDBConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
