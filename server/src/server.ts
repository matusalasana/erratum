import { createServer } from "node:http";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectDB, pool } from "./db/index.js";
import { startRetentionCleanup } from "./db/retention.js";

async function start(): Promise<void> {
  await connectDB();
  const stopRetentionCleanup = startRetentionCleanup();
  const server = createServer(app);

  server.listen(env.PORT, () => {
    console.info(`Erratum API listening on port ${env.PORT}`);
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`${signal} received; closing HTTP server`);
    stopRetentionCleanup();
    server.close((error) => {
      void pool.end().then(() => {
        if (error) {
          console.error("HTTP server shutdown failed", error);
          process.exitCode = 1;
        }
      });
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

void start().catch((error: unknown) => {
  console.error("Server startup failed", error);
  process.exitCode = 1;
  void pool.end();
});
