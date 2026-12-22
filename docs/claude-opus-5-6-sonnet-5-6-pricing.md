# Claude Opus 5.6 / Sonnet 5.6 定价与模型配置

官方资料核对日期：2026-12-22。核对对象为 Anthropic 第一方 Claude API 的公开价格（美元 / 百万 token，全局推理，未乘本项目分组倍率）。来源见文末。

## 模型

| 模型 | Claude API ID | 发布 | 上下文 | 最大输出 |
| --- | --- | --- | ---: | ---: |
| Claude Opus 5.6 | `claude-opus-5-6` | 2026-12-21 | 1M | 128K |
| Claude Sonnet 5.6 | `claude-sonnet-5-6` | 2026-12-21 | 1M | 128K |

## 官方费率

Standard（官网 Model pricing 表，列顺序与网关内置行一致）：

| 模型 | 输入 | 输出 | 缓存读 | 缓存写 5m | 缓存写 1h |
| --- | ---: | ---: | ---: | ---: | ---: |
| Claude Opus 5.6 | 4 | 20 | 0.20 | 5 | 8 |
| Claude Sonnet 5.6 | 2 | 10 | 0.10 | 2.50 | 4 |

- 缓存读为基准输入价的 0.05x（Opus 5.6 $0.20、Sonnet 5.6 $0.10），5m 写 1.25x、1h 写 2x。
- 两个模型在完整 1M 上下文内均按 Standard 价格计费，没有 Haiku 5.5 那样的超 100k 阶梯价。
- Batch API 五折：Opus 5.6 `$2 / $10`，Sonnet 5.6 `$1 / $5`；缓存倍率与 Batch 折扣叠加。
- Fast mode：Opus 5.6 `$8 / $40`，目前仅在 Claude Models on Google Cloud（Anthropic managed / Google managed）提供；第一方 Claude API 不支持 Opus 5.6 Fast，请求 `speed: "fast"` 会返回错误。Sonnet 5.6 没有 Fast mode。Fast 与 Batch 不可叠加。
- US-only 推理（`inference_geo: "us"`）另乘 1.1x；上述表格为默认全局推理价格。

## 网关配置

- `server/src/domain/default-model-pricing.ts`：`DEFAULT_MODEL_PRICING` 增加 `claude-opus-5-6` 与 `claude-sonnet-5-6` 两行 Standard 单价，`effective_from` 为 `2026-12-21T00:00:00.000Z`。与 Opus 5.5 / Sonnet 5.5 一致，内置行保存 Standard 五列单价；启动时只补充缺失行，已有自定义价格和表达式保持原值。
- `server/src/domain/public-models.ts`：`PUBLIC_CLAUDE_MODELS` 增加两个模型，作为官方目录不可用或关闭发现时的兼容探测候选（仍须账号探测成功且价格就绪才会出现在 `/v1/models`）。
- `server/src/domain/cc-request-rewrite.ts` 与 `server/src/domain/claude-gateway.ts`：新模型加入仅支持自适应思考的清单（`thinking.type=enabled` 转为 `adaptive`）、拒绝强制工具调用的清单（`tool_choice` 的 `any/tool` 改为 `auto`）、仅接受默认采样参数的清单（移除 `temperature`/`top_p`/`top_k`）以及 128000 的同步输出上限。探测请求对这两个模型附带 `thinking: { type: "adaptive" }`。
- Batch：网关当前不实现异步 Message Batches 创建、轮询和结果下载，同步 `/v1/messages` 继续拒绝 `service_tier=batch` 或 `speed=batch`；因此内置行只配置 Standard 单价，未加入 Fast/Batch 计费表达式（与 Opus 5.5 / Sonnet 5.5 内置行相同）。如上游平台支持 Fast/Batch，可在“模型定价”中为对应行自行配置表达式。

## 验证

- `npm --prefix server run build` 通过（strict TypeScript 类型检查与编译）。
- 编译产物校验：Opus 5.6 输入 1M = `$4`，缓存读 1M + 1h 写 1M = `$8.2`；Sonnet 5.6 输入 1M = `$2`，缓存读 1M + 1h 写 1M = `$4.1`；`publicClaudeModels()` 包含两个新 ID；`normalizeThinkingToolChoice`/`normalizeModelParameters` 对两个新模型把 `thinking.enabled` 转成 `adaptive`、`tool_choice.tool` 转成 `auto`、移除采样参数并把 `max_tokens` 截到 128000。

## 来源

- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing#model-pricing)（Model pricing、Prompt caching、Fast mode pricing、Batch processing、Long context pricing）
- [Claude Opus 5.6 overview](https://platform.claude.com/docs/en/models/opus-5-6/overview)
- [Claude Sonnet 5.6 overview](https://platform.claude.com/docs/en/models/sonnet-5-6/overview)
- [What's new in Claude Opus 5.6](https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6) / [migration guide](https://platform.claude.com/docs/en/models/opus-5-6/migration-guide)
- [What's new in Claude Sonnet 5.6](https://platform.claude.com/docs/en/models/sonnet-5-6/whats-new-sonnet-5-6) / [migration guide](https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide)
- [Fast mode](https://platform.claude.com/docs/en/build-with-claude/fast-mode#feature-availability)
- [Announcement](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)（2026-12-21）
