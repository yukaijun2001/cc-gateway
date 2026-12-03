# OAuth 令牌被吊销时自动停用账号（2026-12-03）

## 现象

请求日志中出现：

```
上游返回 HTTP 401（authentication_error）。原始消息：OAuth access token has been revoked.
重试次数：2
```

账号的 OAuth 授权已在 Anthropic 侧被吊销，但账号仍是"启用"状态，后续请求会继续选中它，每次都先吃一个 401 再切换账号。

## 改动（server/src/domain/claude-gateway.ts）

1. 新增 `isRevokedOAuthTokenError(status, body)`：仅当状态码为 401，且 `error.message`（或顶层 `message`）匹配 `/OAuth access token has been revoked/i` 时返回 true。其他 401（如 invalid key、普通过期）不受影响。
2. 新增 `disableRevokedAccount(account, …)`：
   - 将账号 `status` 设为 `disabled`（与后台"停用"按钮写入的字段相同），并写入 `error_code: oauth_token_revoked`、`error_message`、`auto_disabled_reason`、`auto_disabled_at`。
   - 不修改 `health_status` / `disabled_at`，因此管理员重新授权后，在后台点"启用"即可恢复，不会卡在不可选状态。
   - 并发保护：只有账号当前仍为 `active`，且库里的 `access_token_enc` 与本次请求实际发送的令牌一致时才停用。若令牌在此期间已被刷新或重新授权，不会误停用。
   - 写一条审计日志 `auditLogs`：`action=auto_disable_oauth_account`，`actor_user_id=null`，`details` 含 `reason` 和上游 `request-id`。
   - 输出单行 JSON 日志 `{"event":"account_auto_disabled","reason":"oauth_token_revoked","account_id":…,"upstream_request_id":…}`，不含任何令牌。
   - 任何异常都被吞掉，不影响当前请求。
3. 重试循环：收到 401 时读取响应体判断是否为吊销。若是吊销，先停用账号，再按原逻辑切换到其他账号；**跳过**同账号刷新令牌重试（吊销后刷新没有意义）。
4. `updateAccountMetrics`：已被自动停用的账号，最终错误统计不再把 `error_code` 覆盖为 `upstream_error`，保留 `oauth_token_revoked` 便于后台识别。

## 行为说明

- 有其他可用账号时：本次请求自动切换并成功，被吊销的账号从此不再被选中。
- 没有其他账号时：本次请求仍返回上游 401，账号同样被停用。
- 恢复：重新授权（导入新令牌）不会自动启用，需要管理员在账号详情里手动"启用"。

## 测试

`server/test/oauth-revoked-auto-disable.test.mjs`（tests 目录不入库）：

- 匹配规则：只有 401 + 吊销文案才匹配。
- 吊销 401 → 账号停用、写审计、日志不含凭据、切换到 B 成功、后续请求不再选中 A。
- 只有一个账号 → 停用，且不做同账号刷新重试，`error_code` 保持 `oauth_token_revoked`。
- 普通 401 → 不停用。
- 令牌已变化 / 账号已非 active / 账号不存在 → 不停用。

全量回归与 HEAD 基线对比：失败名单完全一致（均为环境原因），基线额外失败的 4 个正是本次新增用例。
