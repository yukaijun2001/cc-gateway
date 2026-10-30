# BackendService 原地 TypeScript 迁移

## 实现与入口

- 原 `server/compat/backend/service.mjs` 的 1,410 行业务实现迁入 `server/src/services/backend-service.ts`，不是在旧 JS 上添加类型声明。
- `server/compat/backend/service.mjs` 仅重导出编译产物；原有 HTTP、Docker 启动及测试调用路径继续可用。
- `server/src/services/backend-contracts.ts` 描述仓储、事务、调用者、查询、验证码和授权容量边界；可扩展 JSON 字段保持 `unknown`，由原有操作解释。不增补数据清洗、改写隐式转换或调整参数校验先后。
- `server/src/domain/schema.ts` 的三个 public 投影仅补充返回类型/重载，保持投影与递归凭据过滤逻辑不变。
- 严格配置保持 `strict: true`、`noUncheckedIndexedAccess: true`、`skipLibCheck: false`。服务实现与生成的公开声明不含 `any`，没有 `@ts-ignore`、`@ts-nocheck`。

```mermaid
flowchart LR
  H[原 HTTP / Docker 调用方] --> C[server/compat/backend/service.mjs 兼容入口]
  C --> S[TypeScript BackendService]
  S --> D[TypeScript schema / ConsoleSessions / auth]
  S --> R[PostgreSQL 或隔离测试仓储]
  S --> J[现有账单 / OAuth / SMTP / 代理等集成]
```

## 不变的业务范围

- 6 个角色的账号、用户、供应商、分组、代理、API Key 权限边界。
- 密码长度、UTF-8 字节限制与 bcrypt；验证码冷却、错误尝试次数、单次消费、注册 token 邮箱绑定。
- JWT/session 的生成、存储、刷新撤销、当前用户角色及状态查询次序。
- 分组倍率、配额与 IP allowlist 的原始转换规则；请求、缓存 token、用量与客户端消费累计。
- OAuth 元数据校验、公开投影、账号操作与 import 委托。
- 授权容量事务检查、审计字段去敏、Kafka best-effort 行为。
- BillingService 方法的原始参数顺序、调用 this 和返回值身份。
- 未改 HTML、CSS、组件 DOM 或产品功能规则。

## 验证

冻结文件 `server/test/fixtures/backend-service-before-typescript.json` 保存迁移前实际源码。`server/test/backend-service-migration.test.mjs` 将冻结实现与 TS 编译实现分别运行在相同隔离仓储，对返回值、错误结构与全部持久状态做差分。随机 UUID、token、hash 采用一致引用映射归一化；时钟固定；session hash 另验证原值。

新增 6 组差分测试涵盖：

1. 六角色及未登录调用者 × 35 个本地资源操作。
2. 非法/非规范输入、错误顺序、身份冲突、资源增改删和审计。
3. 缓存读写 token、倍率、消费累计、blocked 请求、分页 cursor、用户/供应商用量。
4. 验证码冷却/尝试/重复消费、注册绑定、禁用账号、session 刷新及撤销。
5. bcrypt 与密码边界、新账号密码登录、默认账号/分组重复初始化。
6. 账单委托全部 17 个方法的参数和返回对象身份。

执行结果（本地，2026-10-29）：

```text
npm --prefix server run build
# 严格类型检查、编译、迁移文件复制通过

node --test server/test/backend-service-migration.test.mjs \
  server/test/auth.test.mjs server/test/domain-migration.test.mjs src/test/*.test.mjs
# 101 passed / 0 failed / 0 skipped
```

没有使用云服务器、真实 Claude 账号、真实模型调用、真实邮件发送或外部代理探测。Docker/数据库集成测试由项目总体验证阶段单列，不能把上述内存仓储差分称为生产验证。

## 当时的依赖边界（历史快照；后续已完成）

本服务迁移不等于所有后端业务已迁完。它仍调用现有 `billing-service.mjs`、`console-data.mjs`、`integrations.mjs`、`oauth-token-import.mjs`、`proxy-transport.mjs`、`license-service.mjs`、`smtp.mjs` 等模块；其中其他并行迁移的模块以最终仓库实况为准。相应 `.d.mts` 仅给出消费端所需契约，不声明这些 JS 模块已全部迁入 TS。`server/compat/backend/index.mjs` 本轮未迁移。


2026-10-30 follow-up: the listed domain dependencies and standalone backend
factory have now migrated to TypeScript. BackendService imports these TS peers
directly; the previous paragraph records the earlier intermediate snapshot.
See `backend-entries-migration.md`, `integrations-migration.md`,
`claude-gateway-migration.md` and the current scope audit for final status.
