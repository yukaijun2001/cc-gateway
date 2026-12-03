# 账号列表：一键清空全部账号的失败历史（2026-12-03）

## 需求

账号详情里已有单账号「清空失败历史」按钮。现在在账号列表工具栏增加「清空全部失败历史」，一次清空所有可管理账号的「请求失败（历史）」展示。

## 后端

- 新接口 `POST /api/admin/oauth-accounts/clear-failure-history`，body 必须是 `{"confirm": true}`，否则返回 400 `confirmation_required`。
- 权限：仅平台管理员和供应商。普通用户、观察者返回 403。
- 范围：未删除、受支持的 Claude 账号，且调用者对其可写（`accountWritable`）。因此管理员清空全部账号，供应商只清空自己名下的账号。
- 语义与单账号清空完全一致（`server/src/domain/account-failure-history.ts` 中的 `clearAllAccountsFailureHistory`）：
  - 失败请求日志打上 `account_failure_history_cleared_at`。
  - 孤儿用量行和已标记日志对应的用量行，记入 `settings` 的 `account_failure_history:<accountId>`。
  - 请求日志、请求详情、计费和用量都不删改。账号健康状态不变。
  - 只标记已经落库的行，清空之后才写入的失败仍会显示。
- 实现上日志索引只建一次，复杂度是 O(logs + usage)，不会按账号数重复扫描。整个操作在一次 `store.transact` 内完成。
- 审计：写一条 `action=clear_all_account_failure_history`，`resource_id=null`，`details` 包含 `cleared`、`accounts_scanned`、`accounts_cleared`。
- 返回：`{ ok, cleared, accounts_scanned, accounts_cleared, accounts: [{account_id, cleared}], cleared_at, request_logs_retained, usage_records_retained }`。
- 路由：`clear-failure-history` 已加入 `actionNames` 和供应商 POST 白名单。

## 前端

- `src/api/oauth-accounts.ts`：新增 `clearAllFailureHistory()`。
- `src/pages/accounts/accounts-page.tsx`：在工具栏「刷新全部用量」之后加按钮「清空全部失败历史」。
  - 只有管理员和供应商能看到。列表未就绪或正在加载时禁用。
  - 点击后弹出危险确认框。完成后提示「已清空 N 个账号共 M 条失败历史展示……」，失败时提示错误原因。

## 测试

`server/test/clear-all-failure-history.test.mjs`（tests 目录不入库）覆盖以下场景：

- 未确认返回 400；user / account_viewer 返回 403；两种情况数据都不变。
- 管理员跨账号清空：
  - 包含只填了 `oauth_account_id` 的行和孤儿用量。
  - 已删除账号和成功请求不受影响。
  - 日志、用量、账号原样保留，并写入审计。
  - 清空后新写入的失败仍可见；重复执行时计数正确。
- 供应商只清空自己名下的账号。
- 同一份数据分别走单账号清空和全部清空，标记结果与 settings 完全一致。

全量回归与 HEAD 基线对比：没有新增失败，基线多出来的失败用例均为本次和吊销自动停用两项新功能的测试。
