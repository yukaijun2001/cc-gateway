# 账号容量排队与 Retry-After 估算（2026-12-22）

## 背景

`/v1/messages` 在候选账号的在途并发已满时返回 `503 account_concurrency_exhausted`。旧实现立即拒绝，且统一返回 `retry-after: 1`，短时并发尖峰会让客户端反复撞墙，请求日志也只能看到连续的网关拦截。

## 行为

- 在初次选号前增加有界等待：默认最长 `5000ms`，仅在 `account_concurrency_exhausted` 或 `session_slots_exhausted` 时等待；`model_probe_in_progress`、冷却、无可用账号等仍立即返回。
- 等待期间**不占用账号 lease**；同进程内 `releaseAccount` 会立即唤醒等待者，其他副本的释放与自然过期的 lease 由 `100–750ms` 的带抖动退避轮询发现，避免大量等待请求同时打数据库。
- 等待到上限仍未拿到容量时，才返回与之前一致的 `503`、`block_reason` 与错误结构；`latency_ms` 会包含这段等待，便于在请求日志中识别。
- 客户端断开（`req.aborted` / `res.close`）会立刻结束等待；若已拿到 lease 会先释放，再记录一条 `status: cancelled`、`status_code: 499` 的日志，不向上游发送请求。
- `Retry-After` 不再固定为 1 秒：基于相关账号最近一次推理耗时（`usage.last_latency_ms`，缺省 5 秒）减去当前 lease 已运行时间，并受 lease 剩余有效期约束，取最短值，范围 `1–30` 秒。模型探测占用的提示最多 5 秒。

## 配置

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `CLAUDE_ACCOUNT_MAX_CONCURRENCY` | `5` | 单账号在途并发上限；账号自身 `max_concurrency` 优先。 |
| `CLAUDE_ACCOUNT_WAIT_MS` | `5000` | 容量不足时的最长排队等待毫秒数；`0` 关闭等待，恢复立即 503。范围 `0–60000`。 |

两项均可在 `docker/.env` 覆盖，Compose 已透传到 gateway 容器。

## 验证

- `npm --prefix server run build` 通过。
- 已运行临时容量等待回归（文件仍不进入 Git）：并发占满后等待并在 lease 释放时成功选号、等待超时返回 503 与估算的 `retryAfter`、`CLAUDE_ACCOUNT_WAIT_MS=0` 立即返回、等待中断开后立即结束、`Retry-After` 随观测耗时变化并保持 1–30 秒范围。
