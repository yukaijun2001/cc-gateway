# 梧桐采购测评问题清单：归因与修复（2026-11-13）

后续行为已调整，见 [调用方 system、真实响应头与策略同步修复](gateway-contract-policy-sync-2026-11-13.md)。本文保留原审计时结论，不代表后续版本仍按原模板规则覆盖 system。

两份清单（`claude-fable-5-2` 18 项、`claude-haiku-5-5` 18 项）的测试批次都在 2026-11-11 23:12–11-12 00:11，早于 11-12 的两次修复。

测评方看到的链路是 **测评方 → New API 中转 → 本网关 → Anthropic（OAuth 账号）**。New API 一层的证据：

- 192/192 响应带 `x-new-api-version`、`x-oneapi-request-id`；
- 错误体是 New API 的格式（`model_not_found`、`under group claude-code (distributor)`、`error.type='<nil>'`、`new_api_error`）；
- 测试用到了 `chat/completions` 端点。本网关没有这个端点。

以下按源码逐条归因。“本网关”表示源码中能找到对应的改写行为。

## 一、本网关造成，本次已修复（所有账号生效）

| 清单项 | 原因 | 修复 |
| --- | --- | --- |
| F52-07 / H55-05：消息内 `output_config` 变成空 system 块（S12） | 官方的按消息调 effort 写法是 `{"role":"system","content":[],"output_config":{...}}`（beta `mid-conversation-output-config-2026-07-01`）。`relocateMisplacedRequestFields` 把它当成放错位置的字段，提升到顶层；顶层已有值，于是这个值被丢掉，留下空 system 消息，上游报 `messages.2: system content must contain at least one block`。11-12 加的“删除空 system 消息”会把这条消息整条删掉，结果变成 200 但 effort 没切换，属于假成功。 | system 消息上的 `output_config` 不再提升；带 `output_config` 的空 system 消息不再删除。调用方发了该 beta 时一并转发（见下一行）。 |
| F52-17 / H55-17：`task_budget` 报 `Extra inputs are not permitted` | 模板模式用模板自带的 `anthropic-beta` 替换调用方的，直通模式不发调用方的 beta，所以调用方的 `task-budgets-2026-03-13` 从未到达上游。11-12 的修复改成了静默删除 `task_budget`，同样是假成功。 | 撤销静默删除。新增 `withCallerFeatureBetas`：请求体用到 `task_budget` 或按消息 `output_config` 时，把调用方自己发来的对应 beta 追加到出站请求头，但不追加被策略屏蔽的 beta。调用方没发 beta 时字段照常发送，由上游返回官方 400。注意：官方文档写明 task budgets 不支持 Claude Code 产品面，OAuth 账号上是否可用只能实测。 |

## 二、本网关造成，由新开关“严格契约（不静默改写）”修复

开关字段是 `validate.strictContract`，默认关闭，现有账号行为不变。测评方要求“提供契约严格模式开关”（H55-09），所以按需对这个渠道的账号开启即可。开启后：

| 清单项 | 原因 | 开关开启后 |
| --- | --- | --- |
| F52-02 / H55-02 中的 E18（system 前缀不生效） | 积极伪装和第三方兼容模式用模板 system **替换**调用方 system，调用方的 system 被完整丢弃。策略编辑器的说明里写着“会覆盖客户端 system”，属于原设计。 | 先发模板前缀，再原样接上调用方 system。 |
| F52-01 / H55-01 / F52-14 / H55-13：改 1 字节仍 `cache_read=1974`、没带断点也报缓存 | 不是整请求结果缓存。网关没有响应缓存。模板 system 自带 2 个 `cache_control`（共约 5.9k 字符），命中的是这段模板前缀。调用方的前缀被丢弃了，改哪个字节都不影响。两个模型读数一样，也因为模板是同一份。 | 模板块不再带缓存断点，缓存计数只反映调用方自己设的断点。调用方 system 保留后，改字节会改变前缀。 |
| F52-14 / H55-13：第 5 个缓存断点被接受 | `capCacheControl`（默认开）静默删掉超出 4 个的断点。 | 不删，由上游判定。`forceCacheTtl5m` 同样跳过。 |
| F52-10 / H55-09（E03 / E04 / E08 / C03）、F52-04 / H55-06（C24） | 兼容改写：`thinking` 的 disabled 被注入为 adaptive、enabled+budget 被转为 adaptive；`tool_choice` 的 any/tool 被改为 auto；`temperature` 被 `normalizeTemperature` 删除；11-12 起 `top_p`/`top_k` 也被删除；`max_tokens` 被截断；`anthropic-version` 被模板的 `2023-06-01` 覆盖。 | 以上全部原样转发。调用方声明了 `anthropic-version` 时使用调用方的版本。上下文管理和 thinking 不再自动注入。字段提升、`safeguards` 删除和空 system 删除也跳过。 |

开关开启后**仍会执行**的处理，以免误解：

- 模板 system 前缀仍会发送；
- “移除 metadata”“截断 tool_use 后多余块”“思考历史策略”仍按各自的开关执行；
- 入口处对 `max_tokens` 等字段的提升发生在选定账号之前，不受这个开关影响。

另外，测评方有两项判断与官方文档不符：Haiku 5.5 在 effort 不超过 high 时接受 `thinking: disabled`，也接受强制 `tool_choice`。所以 H55-09 的 E03、E08 在 Haiku 5.5 上本应返回 200。

## 三、本网关造成，但属于设计或需要你决定，本次未改

| 清单项 | 说明 |
| --- | --- |
| INJ-02 / INJ-04 / B12：模型自称 Claude Code、看到 system 轮次 | 来自 CC 模板 system 前缀 “You are Claude Code, Anthropic's official CLI for Claude.”。OAuth 账号路径依赖这段前缀，严格契约模式也照样发送。除非换成 API Key 类账号，否则无法消除，应如实向客户书面说明。 |
| F52-15 / H55-15：旧版 Claude Code UA 被接受 | 模板头会替换调用方的 UA，调用方 UA 从未到达上游。这是模板的设计。 |
| F52-08 / H55-03：缺少官方 `anthropic-*` 响应头 | 本网关只返回 `content-type` 和自己的 `x-request-id`，不转发上游的 `request-id` 和 `anthropic-*` 头（New API 也会替换）。可以改成转发上游真实的 `request-id`，但 OAuth 账号的 `anthropic-ratelimit-unified-*` 等头会暴露账号类型，是否转发需要你决定。**不应伪造任何官方头。** |
| F52-06 / H55-08：签名块跨对话回放仍 200 | 签名块原样到达上游（对照组“篡改 1 字符”返回了 400）。原来改 system 这一轴被模板替换掩盖了，严格契约模式下已恢复。跨对话回放返回 200 取决于上游：`prefix_mismatch_behavior` 未设置时，结果因模型和账号而异。 |

## 四、不是本网关造成

| 清单项 | 依据 |
| --- | --- |
| F52-03 / F52-15 PDF / H55-14：`chat/completions` 的 PDF、视频 | 本网关只有 `/v1/messages` 和 `count_tokens` 两个端点，没有 `chat/completions`。 |
| F52-12 / H55-11：`count_tokens` 返回 404 | 本网关提供 `/v1/messages/count_tokens`（`routes/gateway-http.ts:110`）。404 来自前面一层。 |
| F52-09 / H55-04：503 错误体泄露分组名 | 这是 New API 的错误文案。本网关对未知模型返回 400 “Requested model is not available”。 |
| H55-16：`error.type='<nil>'` | 本网关的错误都带 `type`，上游错误体原样转发。这是 New API 重新包装造成的。 |
| C07：缺少 `max_tokens` 仍返回 200 | 本网关会返回 400 “a positive integer max_tokens is required”，说明是前一层补上了该字段。 |
| `cache-version` 头、`x-new-api-*` 头 | 源码中没有这些头。 |
| F52-A07：非法 `speed` 值返回 200 | 本网关原样透传 `speed`。 |
| F52-05 / H55-07：assistant 消息里的 document 块被接受 | 本网关不改写这类块。 |
| F52-16：没有 thinking 块；`thinking_tokens=0` | 本网关不改动响应内容。5.x 模型的 `display` 默认是 omitted，adaptive 模式在简单问题上可能完全不思考。 |
| F52-18：响应里的 `safeguard_results` | 本网关不会添加这个字段，它随上游响应原样返回。 |
| 计费标定、余额分辨率、延迟、拒答语义 | 涉及商务、New API 余额口径、链路层数和模型行为，与代码无关。 |

上表最后五项只能从源码排除本网关，无法确定是上游还是 New API 造成的。可以在请求日志详情（`always` 模式）中对照同一 trace 的“实际出站请求体”和“上游响应体”确认。

## 验证

- 新增 `server/test/strict-contract.test.mjs`，共 4 项。它通过 HTTP 路径检查实际发往上游的请求头和请求体，覆盖四种策略，开关开/关两种状态都测。
- 更新 `upstream-400-compat.test.mjs` 中的 `task_budget` 用例。
- 在 HEAD（fcfec77）上，4 个新行为全部失败；“开关关闭时保持原行为”的用例在 HEAD 上通过。修改后全部通过。
- 服务端完整回归：失败集合与 HEAD 相同，均为既有的环境类失败和冻结快照差分失败，没有新增。
- 前端 TypeScript 检查通过。新开关的界面没有截图验证。
- 测试使用本机受控上游，没有调用真实推理，也没有部署。
