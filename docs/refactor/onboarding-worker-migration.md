# 自动上号执行器与账单 HTTP 原地迁移

日期：2026-10-30。

- `server/src/domain/onboarding-worker.ts` / `onboarding-worker-contracts.ts`：原队列执行实现迁入 strict TypeScript；旧 MJS 仅转出同一编译产物。
- `server/src/routes/billing-http.ts`：原账单路由完整迁移；HEAD→GET、识别顺序、角色判断、状态码、解码、BackendError 身份和订阅列表响应保留。
- `.d.mts` 指向 TS 源码，首次构建不依赖已有 dist。冻结迁移前源码用于双实现对照。

执行器保留：任务触发/批量/并发上限、日志与用量去重后的 RPM、活跃 lease 并发、队列配置快照优先级、拥有者校验、过期 claim 恢复、数据库提交后的防重复导入标记、终态保护/一次写入重试、运行计数、故障隔离和 stop drain。未知持久化字段保持入口边界的既有 JavaScript 解释，不增加新校验或改变数据。

验证：

- `npm --prefix server run build`：strict build 通过。
- `server/test/onboarding-worker-migration.test.mjs` + `src/test/onboarding-worker.test.mjs`：18/18，0 skip；固定时钟的多输入差分及原队列回归。
- `server/test/billing-http-migration.test.mjs`：2/2，覆盖20路径 × 2前缀 × 6方法 × 7身份（含匿名），外加领域错误、异常/解析失败和历史数组/包装响应。

没有执行真实 Claude 授权，不把注入 importer 的队列验证声称为真实上游上号成功。全局 PostgreSQL 和 Docker 复验见 STATUS。
