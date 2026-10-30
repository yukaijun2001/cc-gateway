#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createConfiguredStore } from "../domain/adapters.js";
import { developmentAccountsPolicy, initializeDevelopmentAccounts } from "../domain/development-accounts.js";

const DEFAULT_DATA_FILE = fileURLToPath(new URL("../../../src/.data/state.json", import.meta.url));
const args = process.argv.slice(2);

function usage() {
  process.stdout.write(`初始化本地六种控制台测试账号（不操作目标网站）。

用法：
  ENABLE_DEVELOPMENT_ACCOUNTS=true node backend/seed-development-accounts.mjs [--data-file /绝对路径/state.json] [--json]

选项：
  --data-file PATH  JSON 数据路径；默认读取 DATA_FILE 或 src/.data/state.json
  --json            输出不含密码/哈希的初始化结果
  --help            显示此帮助

必须显式设置 ENABLE_DEVELOPMENT_ACCOUNTS=true。
NODE_ENV=production 时还需 ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION=true。
尊重 STORAGE_BACKEND/PERSISTENCE_BACKEND；选择 PostgreSQL 时使用其已配置的适配器。
已有账号不会重置密码、角色或状态；标识冲突会跳过并以退出码 2 结束。
账号说明：project/docs/DEVELOPMENT-ACCOUNTS.md
`);
}

async function main() {
  let dataFile = process.env.DATA_FILE || DEFAULT_DATA_FILE;
  let json = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--help" || arg === "-h") { usage(); return; }
    if (arg === "--json") { json = true; continue; }
    if (arg === "--data-file" && args[i + 1] && !args[i + 1]!.startsWith("--")) { dataFile = args[++i]!; continue; }
    throw new Error(`未知参数或缺少参数值：${arg}`);
  }
  const policy = developmentAccountsPolicy(process.env);
  // Do not construct PostgreSQL/JSON adapters at all while this is disabled.
  const store = policy.enabled ? createConfiguredStore({ dataFile: path.resolve(dataFile), env: process.env }) : null;
  try {
    const result = await initializeDevelopmentAccounts(store, { env: process.env });
    if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else {
      process.stdout.write(`本地测试账号：${result.enabled ? "已启用" : "未启用"} (${result.reason})\n`);
      process.stdout.write(`创建 ${result.created}；已有 ${result.existing}；冲突 ${result.conflicts}；依赖未满足 ${result.blocked}\n`);
      for (const account of result.accounts) {
        const changed = account.status === "existing" && (!account.password_matches || !account.role_matches || !account.parent_matches || !account.agent_matches || !account.identifier_matches || !account.login_kind_enabled);
        process.stdout.write(`${account.status}\t${account.identifier}\t${account.label}${changed ? "（现有配置已变化，保留未覆盖）" : ""}\n`);
      }
    }
    if (result.conflicts || result.blocked) process.exitCode = 2;
  } finally {
    if (typeof (store as { close?: () => Promise<void> } | null)?.close === "function") await (store as { close(): Promise<void> }).close();
  }
}

main().catch((error) => {
  process.stderr.write(`初始化失败：${error.message}\n`);
  process.exitCode = 1;
});
