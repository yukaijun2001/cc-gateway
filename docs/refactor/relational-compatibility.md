# 关系数据库与原控制台兼容记录

## 原地迁移范围

- PostgreSQL 不再把全部业务状态写入单个 `backend_state` JSONB 文档。
- 用户、客户端密钥、OAuth 账号、分组、策略、代理、套餐、订阅、订单、用量、日志、告警等分别存入关系表。
- OAuth 密文凭证在独立 `oauth_credentials` 表；账号分组、策略分组、代理授权使用关联表。
- 业务标识为 UUID，时间列为 `timestamptz`，金额和倍率为精确 `numeric`。
- 领域服务仍使用原 `read/transact` 接口；仓储将事务快照映射成关系行，并只写变化的行。它不是把全部领域逻辑逐条改写成 SQL。
- 未完全固定结构的扩展协议/配置字段仍保留在各行 `extras JSONB`，不保存整行或整库的重复副本。

## 为什么部分关系没有目标侧外键

本次是技术栈迁移，不改变原接口删除规则。原代码有明确的“删除实体但保留历史/引用 ID”行为，因此不能无条件加入 `ON DELETE RESTRICT`、`SET NULL` 或 `CASCADE`：

| 原接口/行为 | 必须保留的语义 |
| --- | --- |
| 删除分组 | 仍由原业务代码拒绝被客户端使用的分组；允许的删除不因账号或策略中的旧分组 ID 新增 500 |
| 删除套餐 | 有活动订阅时仍拒绝；只有过期订阅/历史订单时可删除，历史 `plan_id` 保留 |
| 原用户硬删除接口 | 不新增数据库引用约束阻止；相关账单、密钥、会话等保留其原始用户 ID |
| 删除伪装模板 | 原业务动作明确解绑账号，仍执行该动作，不依赖数据库隐式解绑 |
| 删除 TLS 配置 | 被模板使用时仍返回原 409；可删除时不由数据库额外改写账号的历史 ID |
| 删除代理 | 有在用账号仍返回原 409；批量删除按原选项归档/重新分配，代理仍按原流程软删除 |

因此，目标引用保留 UUID 列和查询索引；只有真正从属父实体的凭证、关联行保留父侧级联外键。历史日志/用量不因账号或用户删除而级联消失。没有为了迎合数据库约束而修改任何业务删除算法。

## 金额、倍率的 JSON 表示不变

固定 `numeric(24,9)` 会把字符串 `0.50` 读成 `0.500000000`，也会截断超过固定小数位的原输入，因此使用不固定 scale 的 `numeric`。

- 原 JSON 数字读回仍是数字。
- 原 JSON 字符串数字读回仍是字符串，保留小数位、正负号、前导零及指数记法。
- `numeric_formats` 只记录格式元信息：符号、整数宽度、小数宽度、指数写法、首尾空白；不保存金额的第二份数值。
- `field_names`/`string_fields` 区分原本未出现的字段、显式空值和字符串数字，避免技术迁移改变 HTTP 字段类型。
- 实测包括 `0.50`、`0.500`、`+000.5000`、`.5`、`5.`、`-0.00`、长精度小数、`0012.3400e-2`、`5E+03`。

原通用资源接口还可能保存非标准 JSON 类型。对这类例外值（例如字符串 `"false"`、非 ISO 时间表示、显式 `null` 关联数组、重复 ID 数组），仓储使用该行 `extras` 保存原值，对应 SQL 列置空，不同时保存两份业务值。正常布尔值、标准 ISO 时间、数字、唯一 UUID 关联数组仍进入真实类型列/关联表。这样既不通过数据库强制改变已有 HTTP 数据类型，也不把正常记录退回整行 JSON。

## 控制台状态与认证边界

原控制台页面的 render、DOM、className、表单布局保持不变。

- 原 auth/features/sidebar/theme 四个轻量状态容器的数据迁移到真实 Redux Toolkit store，组件继续使用已有选择器/动作接口。
- 原 `Q/c4` 请求通过 `createAsyncThunk` 执行，原 HTTP 请求、刷新、重试及 `Ia` 错误对象保留。
- 仅在认证网络边界适配后端 `access_token`、`verified_token`、`needs_username`、`is_new_user`；不修改 Claude 凭证导入中的内部字段。
- React-Redux Provider 使用 npm 的同一个 React 实例，不附加第二套 React。

## 验证

测试仅使用本机独立测试数据库的随机 schema，不连接云端服务，也不执行真实 Claude 授权/模型请求：

```sh
npm --prefix server run build
TEST_DATABASE_URL=postgresql://localhost/gateway_relational_refactor_test \
  node --test tests/relational-store.test.mjs \
  tests/relational-delete-preservation.test.mjs tests/console-contracts.test.mjs
node --test test/preserved-console.test.mjs
```

2026-10-29 验证结果：5 个 PostgreSQL/HTTP 测试、5 个原控制台 Redux/认证测试通过。覆盖双实例并发扣费、事务回滚、重启读回、凭证独立存储、金额类型/格式、字段类型/显式空值/缺失值/扩展 JSON、历史账单保留、原删除规则，以及设置/定价/告警/任务队列的实际 HTTP 契约。SMTP、Webhook、Kafka 外部投递及真实上号不属于这些离线回归的已验证结果。

当前 `001_relational_store.sql` 是尚未发布的新结构初始化迁移。旧临时测试卷若已经执行过开发中的另一份 001，校验和检查会阻止启动；应仅清理测试卷后重新初始化，不修改已应用的生产迁移记录。检测到旧 `backend_state` 数据时也会明确停止，而不是静默删除或伪装完成迁移。
