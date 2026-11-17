# 账号额度打满后的冷却与调度（2026-11-13）

## 原问题

选号逻辑只看启用状态、凭证、模型、并发和会话名额，不看额度。一个账号的 5 小时或 7 天额度打满后：

- 单次请求遇到 429 会临时换号，但网关不记录，之后每个请求仍先打到这个号，被拒一次再换号，一直持续到额度恢复；
- 会话粘连会让同一对话一直优先选回这个号；
- 换号时只排除刚失败的那个号，第二次换号时可能又换回第一个号；
- 后台的“冷却中”字段没有任何写入方；每 10 分钟拉取的额度使用率（`claude_utilization`）只用于显示。

## 新行为

新增模块 `server/src/domain/account-cooldown.ts`，`claude-gateway.ts` 负责接入。

1. **429 时记录冷却。** 上游 429 带有 `retry-after` 或 `anthropic-ratelimit-*` 头时（不带这些头的 429 按请求被拒处理，不记冷却），读取恢复时间：
   - 优先读 `unified-status: rejected` 对应的 `unified-reset` 和触发窗口 `representative-claim`（如 five_hour、seven_day、seven_day_opus）；
   - 其次读各窗口的 `unified-<窗口>-status: rejected` 和 `-reset`（忽略 overage、fallback）；
   - 再次读 `retry-after`；
   - 都没有时，使用账号策略中的 `cooldown_seconds`，默认 60 秒；超过 8 天的恢复时间视为无效。
2. **整号冷却和按模型冷却分开。** 窗口名不含模型（five_hour、seven_day）时，写入整号的 `cooldown_until` / `cooldown_reason`。窗口名含模型（opus、sonnet、fable、mythos、haiku）时，只写入 `model_cooldowns.<模型族>`，其他模型照常使用这个号。Fable 和 Mythos 共用周额度；Fable 冷却同时写入后台已有的 `stats.fable5_cooldown*` 字段。已有更晚的冷却时保留更晚的那个。
3. **选号时跳过冷却中的账号**，到恢复时间自动可用，不需要人工处理。最近一次额度刷新显示某窗口已达 100%、且恢复时间还没到的账号，也按冷却处理，不必先挨一次 429。全部账号都在冷却时，网关直接返回 503（`block_reason: account_quota_cooldown`），`retry-after` 为最早恢复的秒数，不向上游发请求。
   - **只有周限制的账号**（额度刷新已标记 `official_quota_status.five_hour = 'disabled'`，后台显示“无 5h 限制”；或额度数据中 five_hour 为 null，或其状态为 disabled、unlimited、inactive 等）完全忽略 5 小时窗口，只按 7 天和模型周额度判断。这一判断与额度刷新 `officialFiveHourStatus` 使用同一组状态。429 路径不受影响，冷却窗口以上游实际返回的为准。
4. **快打满的账号排在后面。** 任一相关窗口用量达到 90% 及以上的账号，排在有余量的账号之后。会话粘连仍然优先，以保留缓存。
5. **单次请求内，换号会排除所有已经失败过的账号**，不会换回已失败的号。记录了冷却的 429 也不再在同一账号上立即重试。

后台的“冷却中”状态、恢复时间和 Fable 可用性会直接显示这些写入。Opus、Sonnet 等按模型冷却目前没有单独的界面展示。

## 验证

- 新增 `server/test/account-cooldown.test.mjs`，共 9 项（含只有周限制账号的用例）：响应头解析、整号与按模型冷却、额度数据视为冷却、全部冷却返回 503 且不打上游、按模型隔离、90% 降级、换号不回头。其中 6 项 HTTP 调度用例在 HEAD（52aad6c）上全部失败，修改后全部通过。
- `upstream-error-display.test.mjs` 中“429 带 Retry-After 时同账号立即重试一次”的断言改为新语义：记录冷却、不重试。诊断文案、请求 ID、Retry-After 的断言保留。
- 服务端完整回归：除上面这一项按新语义更新外，失败集合与 HEAD 相同，均为既有的环境类和冻结差分失败。
- 没有使用真实账号验证。上游额度类 429 的响应头字段名按 Claude Code 客户端读取的 `anthropic-ratelimit-unified-*` 实现；字段缺失时依次回退到 `retry-after` 和策略冷却时间，不会永久禁用账号。
