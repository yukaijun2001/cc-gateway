# 控制台概览 / 仪表盘小时汇总表（2026-12-03）

## 现象

生产环境偶发 `402 license_revocation_unavailable`：控制台、登录、`/v1/messages`、`/v1/models` 同时被拒绝，过一会儿又自己恢复。

## 根因

`/api/console/overview`（管理员概览，7 天窗口）和 `/api/console/dashboard`（用户仪表盘，最多 30 天窗口）在缓存未命中时，会在主线程上把窗口内每一行 `request_logs` / `usage_records` 用 JavaScript 逐行规范化一遍。数据量大的时候，这一步会占住事件循环好几秒。

事件循环卡住期间，授权吊销检查（`remoteRevocationStatus` → `requestJson`）的超时定时器和 socket 回调都没法按时执行，所以请求被判定为超时。授权检查是 fail-closed 设计，于是返回 `license_revocation_unavailable`。远端授权服务本身是正常的。

## 修复方案

1. **迁移 013 `console_usage_rollup`**：新增一张按 UTC 小时预聚合的表，设计和 012 的账户池汇总表一致。
   - `source` 取值：0 表示概览，1 表示仪表盘 usage，2 表示仪表盘 logs。
   - 表中的行由 `console-overview-report.ts` 里的 point builder 生成，和逐行路径用的是同一份代码。
   - `request_logs` / `usage_records` 上挂了语句级触发器，只负责把受影响的小时写进 `console_usage_rollup_dirty`。TRUNCATE 会清空 fingerprint，触发整表重建。
2. **读取（`console-usage-rollup.ts`）**：
   - 已结算的小时用一条 SQL `GROUP BY` 读出。
   - 脏小时，以及跨窗口边界的那一小时，走原始逐行代码。
   - 两部分得到的 points 合并后，交给同一个 `overviewFromPoints` / `dashboardFromPoints` 生成报表。
   - 读取包在 SAVEPOINT 里，出任何错误都返回 `null`。
3. **调用方**：`overviewFor` / `dashboardFor` 先尝试读汇总表，返回 `null` 时回退到原来的逐行路径，所以输出和以前一致。`sharedDashboardSource` 去掉了字节数测量。
4. **维护**：在 `account-report-worker`（worker 线程）中，紧跟账户池汇总表维护之后执行 `maintainConsoleUsageRollup`，因此不占 API 主线程。
   - 用 advisory lock 保证同一时间只有一个进程在维护。
   - 每次最多运行 10 秒。
   - 首次构建按每块 168 小时推进。
   - 构建完成后，每批处理 5000 条脏记录。
5. **诊断**：
   - 新增事件循环卡顿监控。
   - 授权检查失败时打日志，只记录日志，授权判定逻辑不变。

## 语义变化

- **排序并列时的次序**：概览的 top 列表在请求数相同时，按 cost（取整到 1e-6）比较，再按 label 比较。仪表盘 top 列表在 count 相同时按名称比较。以前并列项的先后取决于行的读取顺序，现在是确定的。
- **缓存时效**：仪表盘数据源的缓存时间仍为 5 秒，按 `consoleReadVersion` 校验版本。缓存期内返回的 `since` / `until` 最多可能滞后 5 秒。
- **浮点精度**：汇总表用 float8 求和，求和顺序和逐行路径不同，结果的相对误差不超过 1e-9。金额仍然按 6 位小数取整。
- **以下情况回退到逐行路径**（返回 `null`，结果与以前相同，只是速度慢）：
  - 存在 legacy 行：`created_at` 为空或非有限值，或者 extras 里带有 `created_at` / `createdAt`。
  - 仪表盘专属：存在用户冲突行，即 extras 里的 `user_id` 与列值不一致。
  - 仪表盘专属：用户 ID 不是 UUID。
  - 当前时区不是整小时偏移。
  - 未处理的脏小时超过 2000 个。
  - 汇总表状态不是 `ready`，或 fingerprint 不匹配。fingerprint 由编译后代码哈希和分组倍率组成，所以每次部署新代码、或修改分组倍率后，在重建完成前都会走回退路径。
  - 某个值无法被聚合精确还原，例如非字符串的 label 或非有限值，此时抛出 `UnsupportedRollupValue`。

## 新增日志（JSON 单行）

| event | 级别 | 含义 |
|---|---|---|
| `event_loop_lag` | warn | 每 5 秒统计一次，最大卡顿 ≥ 1000ms 时输出，字段为 `max_ms` / `p99_ms` / `mean_ms`。 |
| `license_access_check_failed` | error | `checkLicenseAccess` 抛出了异常。字段 `site` 取值为 `auth` / `console` / `gateway.messages` / `gateway.models`，`code` 为错误码。 |
| `license_revocation_unavailable` | warn | 在线吊销检查没有完成。字段 `stage` 取值为 `request` / `http_status` / `response_body`，另有 `http_status`、`elapsed_ms`、`timeout_ms`。 |

以上日志都不包含密钥、凭据或响应体。

排查方法：如果 `license_revocation_unavailable` 的 `elapsed_ms` 远大于 `timeout_ms`，或者前后紧挨着 `event_loop_lag`，说明问题仍然是主线程被阻塞，不是授权服务故障。

## 部署说明

- 服务启动时会自动执行迁移 013，不需要手工操作。
- 上线后的首次构建由 worker 分批推进，进度取决于历史数据量和 worker 的运行频率。构建完成前，概览和仪表盘走原逐行路径，行为与修复前一致。
- 构建进度可以用下面的 SQL 查看：
  ```sql
  SELECT status, cursor_hour, (SELECT count(*) FROM console_usage_rollup_dirty) AS dirty
  FROM console_usage_rollup_state;
  ```
  `status` 变为 `ready` 且 `dirty` 接近 0，说明汇总表已生效。
- 上线后需要观察 `event_loop_lag` 和两类授权日志。

## 测试

```bash
cd server
CONSOLE_ROLLUP_TEST_DATABASE_URL=postgres://... node --test test/console-usage-rollup.test.mjs
```

这是一个差分测试，覆盖 5 种 slice × 2 种 granularity 的概览，以及 5 种窗口 × 2 个用户的仪表盘。它在建表后、插入/更新/删除后（脏小时读 live 数据）、维护后、倍率变更后、时间推移后这几个时点，分别比较汇总路径和逐行路径的输出是否一致。另外验证了 legacy 行和用户冲突两种情况会回退。在 pglite 上通过。

全量回归，与 HEAD 基线对比：

| | 用例数 | 通过 | 失败 | 跳过 |
|---|---|---|---|---|
| 基线（HEAD） | 580 | 492 | 42 | 46 |
| 本次改动 | 581 | 491 | 42 | 48 |

两边失败用例的名单相同，都是环境原因或修改前就已存在的失败，其中包括 `client-cancellation-reporting` 的 blockedCount=0。

本次改动这边比基线少 1 个通过，原因是 `deployment-auth` 的 screenshot workflow 用例在并发跑全量时偶发失败，单独运行该文件时 12/12 通过。
