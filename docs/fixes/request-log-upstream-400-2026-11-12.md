# 请求日志上游 400 排查与修复（2026-11-12）

截图中的记录都来自同一调用方，模型为 `claude-fable-5-2`，形态为 `aggressive`，来源为“上游”。以下逐条区分网关造成的问题与调用方请求本身的问题。官方约束于 2026-11-12 核对：[Models overview](https://platform.claude.com/docs/en/models/overview)、[Thinking](https://platform.claude.com/docs/en/build-with-claude/thinking)、[Preserved thinking](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking)、[Task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets)、[Computer use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)。

## 逐条结论

| 报错 | 原因 | 处理 |
| --- | --- | --- |
| `top_k must be unset when thinking is enabled…` / `top_p must be >= 0.95…` | 网关问题。激进与第三方兼容模式会自动注入 Thinking，但原样转发调用方的 `top_k`/`top_p`。另外 Fable/Mythos 5.x、Opus 4.7+/5.x、Sonnet 5.x、Haiku 5.5 不管是否开启 Thinking，只要采样参数不是默认值就拒绝。 | 新增 `normalizeModelParameters`，在注入 Thinking 之后执行，覆盖所有策略和直通路径。对上述模型移除 `temperature`/`top_p`/`top_k`，不传即使用官方默认值。旧模型开启 Thinking 时移除 `top_k`、移除不等于 1 的 temperature，以及小于 0.95 的 top_p。旧模型未开启 Thinking 时保持不变。 |
| `max_tokens: 500000 > 128000…` | 调用方请求超出模型上限，网关原样透传。 | 按官方公布的同步上限截断：Fable/Mythos 5.x、Opus 4.6+、Sonnet 4.6+、Haiku 5.5 为 128K，Opus 4.5、Sonnet 4/4.5、Haiku 4.5 为 64K，Opus 4/4.1 为 32K。未知模型不截断。 |
| `messages.2: system content must contain at least one block` | 调用方发送了空的对话中 system 消息（`""` 或 `[]`）。 | 空 system 消息不包含任何指令，所以直接移除。本地 tool_use/tool_result 配对校验也会跳过它。非空 system 消息保留。 |
| `tools.0.computer_toolset_20260801: name is not accepted…` | 调用方给 toolset 条目加了 `name`。另外发现一个潜在的网关问题：toolset 条目没有 `name`，激进模式会把历史中的成员调用（`left_click` 等，带 `toolset_name`）误判为未安装的本地工具并转成文本。 | 移除 `*_toolset_YYYYMMDD` 条目上的 `name`。已声明 toolset 的成员调用及其结果保持为协议块，不参与工具改名或别名映射。 |
| `output_config.task_budget: Extra inputs are not permitted` | 网关问题。该字段需要 `task-budgets-2026-03-13` beta。模板模式发送的是模板的 `anthropic-beta`，调用方的 beta 不会转发；直通模式也只发送 OAuth beta。 | 在 `upstream()` 中按最终 `anthropic-beta` 检查：没有对应 beta 时移除 `task_budget` 这个建议性字段，其余 `output_config` 保留。运营可以在策略的“anthropic-beta 追加”中加入该 beta，加入后字段会原样发送。这样不改变 CC 伪装头。 |
| `messages.1.content.0: Invalid signature in thinking block` | 报错末尾没有“bound to a different conversation”之类的说明，按官方文档属于签名被篡改或无法解密，来源是调用方历史。不是切换账号导致的：跨账号的 Fable 5.2 thinking 块会被静默丢弃，不会报错。另外，界面早已提供“签名无效时，当次无 thinking 重试”（`retry_without_thinking`），但服务端一直没有实现。 | 实现该策略：首次请求保留原始历史，只有上游明确返回签名无效的 400 时，才在同一账号上移除全部 thinking/redacted_thinking 历史重试一次，并且不记为账号错误。默认策略仍是“完整保留”，需要在账号策略中选择该选项才会启用。 |
| `messages: Unexpected role "robot"` | 调用方错误，role 只能是 user/assistant/system。 | 不改写，上游错误原样返回给调用方。 |
| `This model does not support assistant message prefill` | 调用方以 assistant 消息结尾。Claude 4.6 及之后的模型不支持 prefill。 | 不改写。删除最后一条 assistant 消息会改变语义，而且服务端工具 `pause_turn` 的续写本来就以 assistant 结尾，不能在本地一概拦截。 |
| `output_config.effort: Input should be 'low'…'max'` | 调用方传了无效的 effort。 | 不改写，也不在本地维护枚举，避免官方新增档位后被网关误拦。 |
| `tools.0: Input tag 'computer_20251124'…` | 调用方错误。Fable 5.2 等 5.x 模型在 Claude API 上只接受 `computer_toolset_20260801`，加 beta 也无效。 | 不改写。两个版本的调用和结果格式不同，需要调用方迁移。 |

## 修改文件

- `server/src/domain/cc-request-rewrite.ts`：`normalizeModelParameters`、`withoutUnavailableBetaFields`、`stripThinkingHistory`；toolset 成员不参与别名映射，也不会被转成文本。
- `server/src/domain/request-protocol.ts`：移除空 system 消息。
- `server/src/domain/claude-gateway.ts`：直通路径也执行参数规整；按最终 beta 头处理需要 beta 的字段；实现 `retry_without_thinking`。

## 验证

- 新增 `server/test/upstream-400-compat.test.mjs`（测试文件按项目约定由 Git 忽略），共 6 项，覆盖四种策略，并通过 HTTP 路径检查实际发往上游的头和请求体。在修改前的代码上 6 项全部失败，修改后全部通过。
- 服务端完整回归 403 项：修改前后失败集合相同，均为 29 项既有失败，包括环境类（Docker、Go uTLS、Redis、安装器等）和已知的 ToolSearch 断言，没有新增失败。
- 测试使用本机受控上游，没有调用真实 Claude 推理，也没有部署。历史日志不会改变，部署后新请求才会应用修复。
