import http from "node:http";
import { pathToFileURL } from "node:url";
import { createApp } from "./app.js";
import { startEventLoopLagMonitor } from "./runtime/event-loop-lag.js";

export async function startServer() {
  const { app, runtime, close } = await createApp();
  const server = http.createServer(app);
  server.requestTimeout = runtime.http.requestTimeout;
  server.headersTimeout = runtime.http.headersTimeout;
  server.keepAliveTimeout = runtime.http.keepAliveTimeout;
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(runtime.http.port, runtime.http.host, () => { server.off("error", reject); resolve(); });
  });
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : runtime.http.port;
  console.log(`Gateway server listening at http://${runtime.http.host}:${port}`);
  const stopLagMonitor = startEventLoopLagMonitor();
  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    const deadline = setTimeout(() => { server.closeAllConnections(); }, 30_000);
    deadline.unref();
    await new Promise<void>(resolve => server.close(() => resolve()));
    stopLagMonitor();
    await close();
    clearTimeout(deadline);
    process.off("SIGINT", shutdown);
    process.off("SIGTERM", shutdown);
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  return { server, close: shutdown };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Server startup failed"); process.exitCode = 1; });
}
