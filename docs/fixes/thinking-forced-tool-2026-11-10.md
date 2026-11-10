# Thinking 与强制工具调用冲突修复（2026-11-10）

## 现象与复现

账号池的最近错误显示 `Thinking may not be enabled when tool_choice forces tool use.`。本地回归在真实请求改写函数上先复现失败，再完成修复。

根因有两条：激进与第三方兼容模板自动注入 `thinking.type=enabled`，未检查入站 `tool_choice.type=any/tool`；无模板直通也没有协调客户端已传入的冲突参数。

官方约束核对日期为 2026-11-10：

- 手动 extended thinking 与 `any/tool` 不兼容。Adaptive thinking 不能与手动模式混为一谈；支持它的部分模型仍能接受强制工具调用。来源：[Thinking](https://platform.claude.com/docs/en/build-with-claude/thinking)、[Define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)。
- Sonnet 5.5、Opus 5.5、Fable/Mythos 5.1/5.2 拒绝强制工具调用，无论是否开启 Thinking。来源：[Thinking](https://platform.claude.com/docs/en/build-with-claude/thinking)、[Sonnet 5.5 migration](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide)。
- 4.7 及之后的模型不接受旧式 `enabled + budget_tokens`。具体支持范围和版本由已核对的明确清单匹配，包括日期后缀，不推测未知未来版本。来源：[Thinking troubleshooting](https://platform.claude.com/docs/en/build-with-claude/thinking-troubleshooting)。
- 工具结果属于同一 assistant 回合，保留签名和原回合的 Thinking 模式，避免中途切换导致降级。来源：[Thinking: tool turns](https://platform.claude.com/docs/en/build-with-claude/thinking)。

## 修复

- 在 `cc-request-rewrite.ts` 的克隆请求上进行兼容处理，覆盖激进、标准、第三方兼容模式；`claude-gateway.ts` 的无模板和关闭模板直通分支应用同一处理。
- 对仍支持强制调用的模型，未开启 Thinking 的 `any/tool` 请求不再注入手动 Thinking，不为其额外提高输出上限。客户端手动 Thinking 与强制调用冲突时，普通新回合保留强制选择，关闭手动 Thinking，并只移除依赖 Thinking 的 `clear_thinking_20251015` 编辑。
- 对正在续接已签名 Thinking 工具回合的请求，保留思考模式与历史，改为 `tool_choice=auto`。
- 对官方明确拒绝强制工具调用的模型，把 `any/tool` 改为 `auto` 并移除仅命名工具选择有效的 `name`。这会放宽强制调用约束，模型仍可能直接返回文本，不能宣称它保证执行指定工具。调用方需要硬性保证时应使用支持强制工具调用的模型。
- 对明确仅支持 Adaptive 的模型，转换旧手动 Thinking 配置，不再注入不支持的手动预算。保留客户端工具定义、输入 Schema、工具参数和签名块，不新增本机工具到共享模板，不自动设置 strict 或改写提示词。
- 成功的新请求沿用原有机制清除网关最近错误快照，历史错误日志保留。
- Batch 保持原禁用状态；未更改价格、倍率、权限、TLS 指纹、数据库和前端页面。

## Docker Worker 验证中发现的路径问题

直接运行生产镜像内账号 Worker，另复现 `runtime_backend_module_missing`。原解析器只查找源码兼容目录，生产镜像没有复制该目录。`account-runtime-backend.ts` 现在优先解析相邻编译后的 `dist/domain/*.js`，保留原路径作为后备，模块白名单不变。修复后 Worker 实际启动并返回 HTTP 200 健康状态。

## 验证结果

- 服务端 strict TypeScript 构建通过。
- 完整服务端回归：363 项，349 通过、14 项因专用环境未配置跳过、0 失败。
- 既有 `src/test` 业务回归：83 项通过、0 失败。
- 网关 HTTP 回归包含 384 种组合：四种策略、Native/Docker 请求封装、JSON/SSE/count_tokens、any/tool、客户端是否自带 Thinking，以及旧模型和新模型。验证发往上游的实际请求体，不只验证辅助函数。
- 实际 Worker 子进程对本机可信 HTTPS 上游完成 24 种转发组合，覆盖 JSON/SSE/count_tokens 与四种策略。
- 生产 Docker 镜像构建通过；Node 22.22.3 中 8 项 Thinking 专项和 2 项 Worker 路径/HTTPS 专项全部通过。测试以只读挂载方式运行，生产镜像本身不包含测试文件。
- 保留无强制工具调用的原有兼容行为；Fable 价格、Batch 拦截和工具注册表回归通过。

```bash
npm --prefix server run build
node --test server/test/forced-tool-thinking.test.mjs server/test/claude-gateway-migration.test.mjs server/test/runtime-services.test.mjs
node --test server/test/*.test.mjs
node --test src/test/*.test.mjs
```

上述上游均为本机受控验证服务，没有调用真实 Claude 付费推理；尚未部署云服务器。测试文件保持 Git 忽略。
