# 账号池报表增量化（小时级 rollup）— 2026-12-02

## 问题

账号池列表（GET /admin/oauth-accounts）依赖账号报表快照。`loadAccountReport` 每次历史 revision 变化都以 `since: null` 聚合**全部**请求日志；金额超过 6 位小数时 SQL 聚合返回 null，还会退回 JS 全量路径。日志越多，每次重算越慢，账号池随之变慢。

## 方案

新增迁移 `012_account_usage_rollup.sql` 与 `server/src/db/account-usage-rollup.ts`：

- `account_usage_rollup`：按 (UTC 小时, 桶类型 0=账号/1=未分配用户, 桶 id) 存放已汇总的数值。每一行都由**原有的 JS 归一化 + 去重逻辑**（`consoleUsageRows` → `usageSummary`）生成，不在 SQL 里重写计费语义，因此 >6 位小数的金额也走同一套代码。
- `request_logs` / `usage_records` 上的语句级触发器在**同一事务**内把受影响的小时写入 `account_usage_rollup_dirty`；TRUNCATE 会清空指纹，触发全量重建。
- `account_usage_rollup_state`：指纹 = sha256(版本号 + 编译后 `dist/domain`、`dist/db` 的 js + 非 1 的客户端倍率)。只要部署了新代码或修改了分组倍率，指纹就会变化，rollup 自动失效并重建。

**维护**（`maintainAccountUsageRollup`）：worker 每次重算快照前，以及内联路径（预算 1s）都会调用。它在 READ COMMITTED 事务里运行，用 `pg_try_advisory_xact_lock` 防止多个进程并发维护。指纹不一致时分块重建（每块 168 小时，可断点续跑）；状态为 ready 后，每批最多重算 5000 个脏小时。

**读取**（`readAccountUsageRollupReport`）：在调用方的 REPEATABLE READ 快照内执行。
- 已结算的小时：一次 GROUP BY，每个窗口用一个 FILTER。
- 脏小时，以及跨越窗口边界的小时（今日 0 点、5h、24h、60s、7/30 天、日历 7/30 天）：从源表按原逻辑实时计算后累加。

**回退**（任何不确定都返回 null，继续走原路径：SQL 聚合 → JS 全量）：
- rollup 未 ready、指纹不一致；
- 存在旧格式时间行（见下方 SQL）；
- 脏小时超过 2000 个；
- rollup 表不存在或读取出错（`tryReadAccountUsageRollupReport` 用 SAVEPOINT 包裹，出错只回滚到保存点，调用方事务里的 SQL/JS 回退照常执行）。

旧版本里“只有消费、没有官方成本”的老行（`legacy_official > 0`）会让整份报表回退到全量路径，现在不再回退。rollup v2 多存了一列 `explicit_official_cost`，只累加显式的 `cost_official`；`official_cost` 仍按原逻辑回退到消费金额。账号详情里的 `cost_official_*` 窗口读的是前者，所以两种口径都和全量路径一致。指纹版本已升到 `account-usage-rollup:v2`，部署后会自动重建。

接入点：
- 快照：`account-report-load.ts` 先尝试 rollup，`account-report-worker.ts` 在开启快照事务前先维护，`adapters.ts` 的内联加载也会维护。
- 列表内联路径与账号详情：`PostgresStore.accountUsageAggregates` 先调用 `readRolledUpAccountUsage`，条件是不按用户过滤，且 since 为空或恰好是 30 天。它在 rollup 的全量报表上用 `projectAccountReport` 按账号或 30 天窗口投影；不满足条件或 rollup 不可用时，退回原来的 SQL 聚合 → JS 路径。详情预取同样走这条路径，不再逐个账号扫描历史。

## 部署

1. 需要重建镜像（迁移 012 打包在镜像内）。
2. 首次启动时 rollup 在后台断点续跑重建，期间读取仍走旧路径，不影响可用性。
3. 每次部署（代码哈希变化）或修改分组倍率都会触发一次重建。生产库很小（约 2 万行），几秒即可完成。

检查是否存在会强制回退的旧格式行：

```sql
SELECT count(*) FROM request_logs  WHERE created_at IS NULL OR NOT isfinite(created_at) OR extras ? 'created_at' OR extras ? 'createdAt';
SELECT count(*) FROM usage_records WHERE created_at IS NULL OR NOT isfinite(created_at) OR extras ? 'created_at' OR extras ? 'createdAt';
```

两条都为 0 时 rollup 才会生效。若不为 0，需要先把时间迁回 `created_at` 列。

查看 rollup 状态：`SELECT status, cursor_hour, (SELECT count(*) FROM account_usage_rollup_dirty) FROM account_usage_rollup_state;`

## 注意

- 浮点求和顺序与全量路径不同（先按小时求和再累加），结果之间可能有约 1e-12 级别的相对误差，显示上不可见。
- 金额精度语义没有变化：使用的仍是原 JS 计算。

## 测试

`server/test/account-usage-rollup.test.mjs`（需要 `ROLLUP_TEST_DATABASE_URL`）是差分测试：在插入、跨小时 UPDATE、DELETE、改倍率、时间推移、TRUNCATE 之后，每一步（维护前与维护后）都把 rollup 结果与 `aggregateNormalizedAccountReports(consoleUsageRows(...))` 逐字段对比。其余用例覆盖以下情况：
- 旧格式时间行会回退；
- 只有消费的老成本行仍然走 rollup，并且全量、30 天投影、单账号投影（经 store）都与按请求范围计算的参考结果一致；
- rollup 表缺失时不会中断调用方事务。

故意篡改 rollup 数据后测试会失败，说明对比确实生效。

```bash
# pglite-server 来自 @electric-sql/pglite-socket；也可以用真实 Postgres
pglite-server -p 5433 -m 20 &
ROLLUP_TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5433/postgres node --test test/account-usage-rollup.test.mjs
```

注意：pglite-server 的所有连接共用同一个会话，各用例按 schema 隔离时 search_path 会互相串。因此在 pglite 上一次跑整个文件，后两个用例会失败，需要每个用例单独起一个 server（`--test-name-pattern`）；4 个用例单独运行都通过。真实 Postgres 没有这个问题。

回归结果：
- 另外 4 个 Postgres 测试文件（aggregates、detail-report、snapshot-http、request-detail-capture）的失败集合与改动前一致，失败的都是环境原因，例如缺少 benchmark 文件、settings 主键冲突。
- 全量套件的失败集合与改动前一致，只多了一个 `deployment-auth` 用例，它单独运行时在新旧两个构建上的结果相同，属于时序抖动。
