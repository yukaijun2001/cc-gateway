# 账号详情加载超时（408 Request timed out）（2026-12-03）

## 现象

请求日志积累多了以后，账号详情弹窗打开越来越慢，最后报「账号详情加载失败 — Request timed out」。408 来自 `gateway-http.ts` 的 30 秒响应超时。控制台会预取大约 20 个账号详情（`/admin/oauth-accounts/:id?include_failure_history=0`），所以失败历史查询不在这条路径上。

## 原因

1. **清空失败历史触发了一场 dirty 风暴。** 「清空全部失败历史」会给所有历史失败日志打上 `account_failure_history_cleared_at`。012/013 的语句级 UPDATE 触发器把涉及到的每个小时都标成 dirty。maintenance 消化完之前，每次读账号报表都要在主线程上用 JS 重新归一化几千个小时的原始行。
2. **每个账号详情各算一遍全量 rollup 报表。** 快照不可用时（跨天、超过 15 分钟、或者还没有生成），每个详情请求都会走 `readRolledUpAccountUsage`。它每次都对所有账号算一次完整报表，再投影到单个账号。缓存按「账号范围 + revision」做 key，而每写入一条请求日志 revision 就会变，所以在有流量时几乎命中不了。20 个预取就是 20 次全量计算，外加 20 个数据库连接。
3. **报表 worker 失败时回到主线程重算。** worker 超时（120 秒，正是历史大的时候最容易发生）后会执行 `#loadAccountReportInline`：在主线程上跑 maintenance 和全历史 JS 归一化，把事件循环堵死。这时不光是详情，所有请求都会 408。
4. **缓存抖动。** 原来的账号报表缓存在 size≥8 时直接 `clear()`，20 个预取会互相把对方清掉。

## 修改

- `server/src/db/migrations/014_rollup_ignore_display_updates.sql`：UPDATE 只有在 rollup 实际读取的列发生变化时才把对应小时标 dirty。`updated_at`、`ordinal` 和 `extras.account_failure_history_cleared_at` 的变化不算。INSERT、DELETE、TRUNCATE 行为不变。
- `server/src/domain/adapters.ts`：
  - 账号报表缓存改为最多 64 条，满了就淘汰最旧的一条，优先淘汰不在计算中的条目，不再整体清空。
  - 新增 `#sharedRollupReport`：每个 namespace 只算一份全账号 rollup 报表，所有账号范围共用，再用 `projectAccountReport` 投影到各自的范围。
    - 正在计算中的报表，如果开始还不到 5 秒，新请求直接加入等待，即使 revision 已经变了。展示上最多晚几秒，而快照本来就允许 15 分钟的延迟。
    - 已经算完的报表只给相同 revision 的请求复用，有效期 1 秒，所以写入之后马上就能看到新数据。
    - 不复用比当前请求 `now` 更晚生成的报表。计算失败不缓存。
    - 数据源的选择顺序不变：rollup → 范围 SQL → JS。
  - worker 失败后不再回到主线程重算。快照保留上一次的值，详情改走上面的共享 rollup 路径。失败会记录日志 `account_report_worker_failed`，每 10 分钟最多一次。没有 worker 的部署（`ACCOUNT_REPORT_WORKER=off` 或注入连接池的情况）仍然按原来的方式在线程内计算。

## 部署注意

只要 `dist/domain` 或 `dist/db` 的代码发生变化，rollup 的 fingerprint 就会变，部署后会自动重建一次 rollup。重建期间读取会慢一些，属于一次性现象。

## 测试

- `server/test/account-usage-rollup.test.mjs`（需要设置 `ROLLUP_TEST_DATABASE_URL`；在 pglite 上要逐个用例运行）：
  - 只改展示字段的 UPDATE 不会让两个 rollup 变 dirty。
  - 3 个账号详情并发请求时，只读取一次 rollup 报表（savepoint 计数为 1），每个结果都和该账号自己的参考聚合一致。写入之后的下一次详情能反映新写入的行。
- 全量回归：592 个测试，失败 42 个。失败用例的名字集合和 HEAD 基线完全一致，都是环境或既有问题。
