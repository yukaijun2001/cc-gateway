# 领域模块原地 TypeScript 迁移

日期：2026-10-29。只搬迁技术实现，不更新默认模型、价格、模板或权限。

## 实现位置

`server/src/domain/` 包含本轮真实迁出的 14 个实现：

- `schema.ts`：集合、DTO 默认值、状态迁移、公开投影。
- `settings-defaults.ts`：标量设置默认值及原修复规则。
- `public-models.ts`、`default-model-pricing.ts`：原模型目录、价格计算与初始化。
- `vendor-scope.ts`：原供应商层级可见范围。
- `auth-methods.ts`、`request-log-settings.ts`：认证方式及请求日志设置。
- `runtime-config.ts`：worker 数量配置。
- `ip-allowlist.ts`：IP/CIDR、代理信任和 IP 日志聚合。
- `upstream-headers.ts`：运行时转发头规则。
- `account-runtime-client.ts`：推理与 worker 生命周期控制请求。
- `account-lifecycle.ts`：账号生命周期、限流和恢复统计。
- `store.ts`：原本地 JSON 仓储的锁、事务、备份与恢复（生产仍使用 PostgreSQL）。
- `secrets.ts`：env/file/Vault 优先级与错误行为，详见 `secrets-typescript.md`。

相应 `server/compat/backend/*.mjs` 现在只 re-export 编译后的同一实现，`.d.mts` 也只 re-export 真实声明，不存在第二份活动实现。`request-billing.ts` 直接依赖 TS 领域价格模块。

## 行为与类型边界

迁移没有新增输入拒绝、改变记录删除规则、重试、HTTP 请求格式或模板内容。原 JSON 数据可能包含非标准时间、可扩展字段、非对象数组项，这些值继续遵守原行为。

独立复核发现并纠正了过度保证的类型：

- `normalizeSettingRow` 不再声称转换后的 `value` 仍是原类型。
- `withTimestamps` 明确覆盖 `updated_at` 为字符串，而不是不真实地返回原输入类型。
- 默认 DTO 接受扩展值，不能声称覆盖后的字段必定为默认字面类型。
- 原始状态的时间字段/集合元素使用 `unknown`；JSON.parse 不直接冒充已验证的业务状态。仓储属性访问仍保持原 JavaScript 取值与抛错语义，没有为类型检查增加业务校验。

严格类型覆盖这批实现，不代表所有旧 JS 调用者已接受严格检查。旧业务服务迁移时还需要继续收敛各资源的 DTO。

## 验证

冻结迁移前实现：`server/test/fixtures/domain-before-typescript.json`（13 模块）；secrets 独立冻结于 `secrets-before-typescript.mjs`。仅测试引用这些基线。

```sh
npm --prefix server run build
node --test server/test/domain-migration.test.mjs server/test/secrets-differential.test.mjs
```

结果 **17/17 通过**：

- 默认 DTO、迁移及错误、敏感字段投影、设置值修复。
- 所有内置模型和多种用量组合价格相同；缓存 1h/5m、无效 token 数、舍入及重复初始化相同。
- 六角色归属、认证设置写入、worker 数量、日志开关、IP/CIDR 和代理信任相同。
- 真实回环 HTTP 对比旧/新 controller 请求的 URL、header、body；stop/remove、活跃 lease 和未确认清理失败行为相同。
- 账号首次限流、恢复比例、生命周期以及旧时间字段别名相同。
- 真实临时文件验证并发事务、跨实例排队、0600 权限、异常回滚、备份恢复、活锁超时、残留死锁恢复、过高 schema 拒绝。仅忽略顶层自动生成的时间，不忽略业务记录内时间字段。
- 真实回环 Vault HTTP 验证秘密读取及必需/可选失败语义，不读取真实秘密。

最终组合回归：`server/test/*.test.mjs src/test/*.test.mjs tests/*.test.mjs`，配置隔离 PostgreSQL 后 **115/115 通过，0 skipped**。临时文件、HTTP 监听及数据库已经清理。

这些结果不覆盖真实 Claude OAuth/推理，也不是对所有原始非 JSON JavaScript 对象或所有网络失败形态的穷举证明。
