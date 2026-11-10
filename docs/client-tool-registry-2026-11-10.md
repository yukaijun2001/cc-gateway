# 客户端 MCP 工具被固定模板覆盖：定位与修复

范围：`baota` 分支，Messages 请求改写、工具别名和响应还原。2026-11-10（Asia/Shanghai）。

## 根因与修复前复现

截图称客户端声明 113 个工具，模型却只看到固定 11 个，并出现客户端没有注册的 `ToolSearch`。该截图不是线上原始请求日志，不能确认线上每一跳；本地源码复现确认了足以产生相同现象的路径。

默认 `validate.aggressiveDisguise=true` 且绑定模板时，`rewriteClaudeRequest` 将 `body.tools` 替换为 `template.tools`。内置 11 工具样本包含 `ToolSearch`，但模板不负责在用户电脑执行工具，因此模板的工具名不能代表客户端实际注册的工具。

最小复现调用真实改写函数，传入 `mcp__openobserve__SearchSQL`、`StreamList` 和 `StreamSchema`，绑定现有 11 工具模板。修复前 3 个测试全部失败：客户端工具被覆盖、空工具请求仍被注入模板工具、已声明的延迟搜索工具和引用被破坏。

## 修复后的工具契约

- 每次请求的 `tools` 来自本次客户端注册表，包括普通工具、MCP 工具、`defer_loading` 和服务端搜索工具。请求没有工具或显式 `tools: []` 时，不注入模板工具。
- 模板保持原有 11 工具样本和原始哈希，不保存用户的 MCP Schema，不改 TLS 指纹、账号授权或模板绑定。
- 原有模板 system/header/context 处理策略继续生效；工具兼容修复不宣称改变上游的身份判断或确保规避上游限制。
- 非 CC 和第三方工具别名只改名字，不再修改 JSON Schema 属性名、`required`、`$ref`、嵌套结构或参数大小写。
- `tool_choice.name` 与历史 `tool_use.name` 同步转换，JSON/SSE 返回再还原为客户端注册的名称；别名冲突不覆盖其他工具，服务端搜索工具定义不改名。
- 工具 Schema 和 `tool_use.input` 是业务数据；保留其中名为 `max_tokens`、`safeguards` 的字段。真正误放在 Messages 内容块中的请求级字段仍按原有兼容逻辑处理。
- 合法搜索引用和延迟标记保留；原有无效引用修复继续生效。历史中已不再注册的工具，在既有强伪装路径使用文本兜底，不把未知工具加入共享模板。
- 修复 SSE 还原器在最后一行没有换行时丢弃尾数据的问题；保留工具输入中的原始字段。
- 控制台对应说明已更新，不再提示强伪装会用模板覆盖客户端工具。

## 验证范围

- 修复前最小用例：3 项失败；修复后通过。
- 113 工具注册表：实际输出保留全部 113 个定义，不注入 `ToolSearch`。
- 完整 HTTP 回归的 24 种组合：4 种策略 × native/Docker 转发路径 × JSON/SSE/count_tokens；验证出站工具、历史配对、Schema、响应名称还原、模板不变和并发租约释放。
- Docker 转发路径使用受控的内部 runtime 响应，未连接真实云端 runtime；测试同时在最终 Node 22.22.3 镜像内运行。没有消耗真实 Claude 额度。
- 全量后端回归、最终镜像工具专项、前端单 JS/CSS 与样式等价检查、Docker 镜像构建通过，具体数量见本轮最终报告。
- 本地证据：`/tmp/tool-registry-before.log`、`/tmp/tool-registry-full-tests.log`、`/tmp/tool-registry-docker-final.log`、`/tmp/tool-registry-frontend.log`、`/tmp/tool-registry-docker-build.log`。测试和日志由 Git 忽略，不提交远程。

## 部署和后续确认

需要更新 Gateway 镜像；若账号使用 `inference_backend=docker`，通过现有部署流程重建相应组件并按原 Worker 更新流程处理。新工具逻辑不需要清空数据库或手动改每个账号的策略。

客户端和 New API 等前置中转也必须实际发送工具注册表。客户端未声明的工具不由网关猜测或创建。旧会话若已有模板虚构的工具调用，可新建会话再验证。

代码只修改 `baota`，尚未推送 GitHub、尚未部署服务器。真实 Claude 和截图所涉远程代理链路尚未在线验收。
