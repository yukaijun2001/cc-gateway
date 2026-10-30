# BillingService 原地 TypeScript 迁移

## 实现边界

- 冻结迁移前 `server/compat/backend/billing-service.mjs`（929 行）的实际原文到 `server/test/fixtures/billing-service-before-typescript.json`。
- 将完整账单实现迁入 `server/src/services/billing-service.ts`；`server/compat/backend/billing-service.mjs` 现在只是兼容导出，不再含有另一份实现。
- `server/src/services/billing-contracts.ts` 以 `unknown` 表示源数据字段，定义账单仓储、故障处理器、费率/结算输入和预览结果；未把 JS helper 声明为已迁移。
- `BackendState` 仅补 `plans`、`subscriptions`、`orders` 三个既存数组字段，供账单事务视图类型化；无运行时状态或数据库迁移。
- `server/compat/backend/billing-service.d.mts` 只转发正式 TS API，不提供伪实现声明。
- 保持 strict、`noUncheckedIndexedAccess`、`skipLibCheck: false`；实现、契约和发出的 `.d.ts` 不含 `any`、`@ts-ignore`、`@ts-nocheck`。

```mermaid
flowchart LR
  R[BackendService / routes] --> C[server/compat/backend/billing-service.mjs 兼容导出]
  C --> B[server/dist/services/billing-service.js]
  B --> S[关系仓储事务与历史状态]
  B --> D[server/src/domain/schema.ts 默认 DTO]
  B --> E[EPay 参数 canonical MD5 / 回调校验]
  B --> V[计划/订单/订阅与钱包视图]
```

## 业务约束

迁移只调整静态类型和模块入口，没有主动修复账单产品逻辑。保留原实现的：

- 平台管理员专属的计划、改余额、发放与订阅管理权限；用户只能查看/订阅自己的记录。
- 金额十进制语法、精度、上下限、CNY→USD 换算方向、既存 rounding 规则、运算先后。
- quota 追加与历史事件记录；pool 续期、升级/降级与旧订阅取消；active 订阅择取与按创建时间顺序。
- 价格建议、套餐推荐互斥、删除/变更前的在用判断、历史套餐/订单字段兼容。
- 订单建立后事务中重新确认方案、价格竞争检查、0 元订单 settlement。
- 回调的商户号、支付方式、金额、MD5 签名验证次序；成功回放幂等及 transaction 内的最终状态检查。
- 账户余额累计、套餐限制窗口、近 30 天消费与充值汇总。
- 原错误码、HTTP 状态、消息和失败字段顺序。

未运行真实支付渠道或提交云端状态；支付回调只用隔离仓储和本地签名输入回放。

## 原实现差分验证

`server/test/billing-service-migration.test.mjs` 将冻结的 JS 实现和 TS 编译产物置于相同固定时钟、环境和初始历史状态中执行，对返回/异常和完整仓储状态做差分。测试会读取冻结 JS 源、把相对依赖映射到当前原 schema 模块，且**不从迁移实现反向生成预期结果**。六类测试覆盖：

1. 空/未登录及 6 种角色对计划、订阅、订单、预览、发放、调整、支付等方法的结果。
2. 金额、小数格式、边界、特性列表、余额、过期时间和错误先后；极端与畸形类型输入。
3. 无/已过期/无效/并存的 pool 与 quota 历史；续费、切换、追加、降级、取消、合并以及当前余额和互斥订阅。
4. 环境变量和持久化设置的汇率优先级、费率语义、过期/无效/边界时间下的钱包 cap 和近 30 天流水。
5. 支付类型、收费与免费订单、付款 URL 编码/签名、待支付订单复用、URL 失败、事务内价格漂移。
6. 有效/无效签名、merchant/type/金额/status 错误、重复成功回放，以及结算事务状态竞争。

本地执行结果（2026-10-29）：

```text
npm --prefix server run build
# strict 类型检查、编译通过

node --test server/test/billing-service-migration.test.mjs \
  server/test/backend-service-migration.test.mjs \
  server/test/auth.test.mjs server/test/billing.test.mjs \
  server/test/domain-migration.test.mjs src/test/*.test.mjs
# 109 passed / 0 failed / 0 skipped
```

以上是本地内存仓储和冻结原实现差分，不代表真实 EPay、生产 PostgreSQL 或 Docker 结算已验收。

后续完整验证：设置 `TEST_DATABASE_URL` 与 `GATEWAY_HTTP_TEST_DATABASE_URL` 为同一个唯一临时 PostgreSQL 数据库后执行 `npm --prefix server test`，**65 passed / 0 failed / 0 skipped**；结束后删除测试库。另执行 `tests/*.test.mjs test/*.test.mjs src/test/*.test.mjs`，**114 passed / 0 failed / 0 skipped**。

冻结的 billing 源文只引用 `./schema.mjs`，不包含 `server/dist`、TS 编译源 import 或新增构建输入依赖。fixture 仅供编译结束后的 Node 差分测试读取；不进入 TypeScript 编译依赖，因此不形成 clean build 引导循环。
