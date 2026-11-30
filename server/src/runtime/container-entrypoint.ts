#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import os from "node:os";

async function readSecret(name: string) {
  const fromEnv = String(process.env[name] || "").trim();
  if (fromEnv) return fromEnv;
  const path = String(process.env[`${name}_FILE`] || `/run/secrets/${name.toLowerCase()}`).trim();
  return (await readFile(path, "utf8")).trim();
}

async function setDatabaseUrl() {
  if (process.env.DATABASE_URL || !process.env.POSTGRES_HOST) return;
  const url = new URL("postgresql://localhost/");
  url.hostname = String(process.env.POSTGRES_HOST || "postgres");
  url.port = String(process.env.POSTGRES_PORT || "5432");
  url.username = String(process.env.POSTGRES_USER || "claude_gateway");
  url.password = await readSecret("POSTGRES_PASSWORD");
  url.pathname = `/${encodeURIComponent(String(process.env.POSTGRES_DB || "claude_gateway"))}`;
  process.env.DATABASE_URL = url.toString();
}

async function setRedisUrl() {
  if (process.env.REDIS_URL || !process.env.REDIS_HOST) return;
  const url = new URL("redis://localhost/");
  url.hostname = String(process.env.REDIS_HOST || "redis");
  url.port = String(process.env.REDIS_PORT || "6379");
  url.password = await readSecret("REDIS_PASSWORD");
  process.env.REDIS_URL = url.toString();
}

// Only Gateway sets these *_FILE variables; sidecars do not receive auth keys.
for (const name of ["JWT_SECRET"]) {
  if (process.env[`${name}_FILE`]) process.env[name] = await readSecret(name);
}
await setDatabaseUrl();
await setRedisUrl();
const command = process.argv.slice(2);
if (!command.length) throw new Error("docker entrypoint needs a command");
const { spawn } = await import("node:child_process");
const child = spawn(command[0]!, command.slice(1), { stdio: "inherit", env: process.env });
child.on("error", () => { console.error("Failed to start application process"); process.exitCode = 1; });
child.on("exit", (code, signal) => {
  if (!signal) { process.exitCode = code ?? 1; return; }
  // Report signal deaths with the conventional 128+N status. Previously a
  // SIGKILL (cgroup OOM) surfaced as a bare exit 1, which hid the cause.
  const number = os.constants.signals[signal as keyof typeof os.constants.signals];
  process.exitCode = typeof number === "number" ? 128 + number : 1;
  if (signal !== "SIGTERM" && signal !== "SIGINT") {
    const hint = signal === "SIGKILL" ? " (likely out of memory: container mem_limit or kernel OOM killer)" : "";
    console.error(JSON.stringify({ timestamp: new Date().toISOString(), level: "error", event: "app_process_signaled", signal, exit_code: process.exitCode, message: `application process terminated by ${signal}${hint}` }));
  }
});
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => child.kill(signal));
