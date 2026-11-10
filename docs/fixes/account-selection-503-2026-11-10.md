# 账号调度 503 修复（2026-11-10）

## 现象与已确认根因

`/v1/messages` 返回 `503 overloaded_error: No active Claude OAuth account is available`。旧调度器把无启用账号、Key 分组没有账号、凭证不可解密和模型权限被排除统一归为 `no_usable_account`，仅凭旧响应不能区分原因。

本地实际请求链复现了一条导致该报错的缺陷：模型返回 `This model is not supported with tool_choice=any.` 等参数不兼容错误，旧模型探测分类器却认定为账号无模型权限，保存最长 6 小时的负面结果。池中全部候选被同样排除后，下一次请求在到达上游之前就返回上述 503。`output_config`、`service_tier` 等带下划线的参数也存在同类误判。

云端请求 `b2171e9f-c646-48dd-ba8c-b6a0eaf416ca` 的日志尚未读取：对当前宝塔服务器的只读 SSH 连接被认证拒绝。因此，上述是已复现的源码缺陷，不能宣称已确认该次云端报错由它引起，或已修复云端实例。

## 修改

- `server/src/domain/model-discovery.ts`：区分请求参数错误和明确的模型权限拒绝；新判定保存 `classifier_version: 2`。
- 旧分类器没有保存完整上游错误，无法可靠区分其负面结果。旧版负面结果变为“待确认”，由原有有限频率探测重新验证；不会直接变为“可用”，也不会进入已验证模型列表。普通首用请求仍遵循既有待确认模型策略，真实官方拒绝会重新记录为不可用。
- 保留已成功验证的正面证据；临时参数错误不能把旧负面结果重新盖章为新版有效拒绝。保留探测冷却、每轮数量限制、并发租约和真实权限检查。
- `server/src/domain/claude-gateway.ts`：事务与后备调度都在当前 Key 的账号分组内判断候选，排除归档账号；503 响应和日志提供明确原因、可操作提示、标准 HTTP `Retry-After` 与 `X-Request-ID`。不泄露其他分组的账号信息。
- `server/src/domain/claude-gateway-contracts.ts`：增加内部调度诊断字段，保留原 `reason` 兼容性。

| `block_reason` | 含义及处理 |
| --- | --- |
| `group_no_active_accounts` | Key 对应调用组内没有启用且未归档的 Claude 账号；检查 Key 与账号的分组绑定。 |
| `no_active_account` | 未指定调用组时，没有符合启用条件的账号。 |
| `account_credentials_unavailable` | 该组候选账号凭证为空或无法解密；检查原加密密钥是否保留，必要时重新授权。 |
| `model_unavailable` | 该组候选账号都被当前有效模型权限证据排除；刷新账号模型探测，或使用其已验证模型。 |
| `account_concurrency_exhausted` | 可用账号的请求并发已满；等待在途请求完成。 |
| `session_slots_exhausted` | 会话槽位被活动请求占用；等待会话空闲。 |
| `model_probe_in_progress` | 模型验证暂时占用调度容量，稍后重试。 |

没有强制清除活动租约、绕过调用组权限、伪造模型可用状态或清空数据库。价格、倍率、TLS 指纹、前端页面和 Batch 禁用策略保持原状。原有 Thinking/强制工具兼容与生产 Worker 路径修复也保留。

## 验证

- 服务端严格 TypeScript 构建通过。
- 完整服务端回归：369 项，354 通过、15 项因专用环境未配置而跳过、0 失败。
- 原有 `src/test` 业务回归：83 项通过、0 失败。
- 生产 Docker 镜像构建通过；镜像内 Node 22.22.3 执行模型分类、恢复、Thinking 兼容和 PostgreSQL 多实例测试共 28 项，全部通过、无跳过。另在独立数据库执行既有 PostgreSQL 模型发现/探测租约测试，1 项通过。
- PostgreSQL 端到端检查：两个 Store 实例共享实际数据库；旧误拒绝恢复后正常转发，参数 400 不再影响后续请求；跨组请求被阻止，真实活动租约保留，释放后恢复；真实 403 模型拒绝仍阻止后续请求。
- 该端到端场景产生 8 条请求日志，其中 3 条网关阻止记录不产生用量；5 条已到上游的用量记录保留真实状态，3 条成功记录按组倍率 0.5 结算、2 条上游错误费用为 0，没有计费失败记录。
- HTTP 回归还验证空组、其他组、停用、归档、凭证不可解密、并发满、会话满和探测占用，以及过期租约自然回收。

测试使用本机受控上游与独立临时 PostgreSQL，没有调用真实 Claude 付费推理，没有修改云服务器。测试文件仍被 Git 忽略，不进入生产镜像或远程仓库。本次修改尚未提交、推送或部署；服务器需要部署包含修复的版本后才能生效。

```bash
npm --prefix server run build
node --test server/test/*.test.mjs
npm --prefix src test
```

上线后使用新响应的 `block_reason`，并通过相同 `request_id` 查请求日志，才能确定具体账号组、凭证或权限问题；不要通过清库、删除密钥或无限提高并发来处理通用 503。
