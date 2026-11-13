# 账号 429 “Error” 排查与修复（2026-11-13）

## 现象

请求日志里出现大量流式请求失败：上游返回 429，错误信息为 `Error`，涉及 opus-5-5 和 sonnet-5-5，每条耗时约 5 秒。

## 确诊依据（请求 0c053392…，分组 wutong，客户端 mg3）

- 上游响应体是 `{"type":"rate_limit_error","message":"Error"}`。
- 响应头**没有** `anthropic-ratelimit-*`，也没有 `retry-after`；`server-timing: dur=55`，上游 55 毫秒就拒绝了。订阅额度真的用完时，429 会带 unified 限额状态和恢复时间。所以这次**不是额度问题**，是请求本身被拒。
- 出站请求头用的是 CC 模板身份（claude-cli UA、`claude-code-20250219` beta 等），但出站 `system` 只有客户端 WorkBuddy 自己的提示词，**第一块不是 Claude Code 身份声明**。

## 原因

`4b35f9e`（10:14）把规则改成“调用方 system 在所有模式下优先”：客户端只要带了 system，网关就完全不发模板 system，包括 “You are Claude Code, Anthropic's official CLI for Claude.” 这一行身份块。修改前后对同一组请求的实测对比：

| 积极伪装模式 | fcfec77（修改前） | 4b35f9e |
| --- | --- | --- |
| 自带 system 的第三方客户端 | 带身份块 | **不带** |
| 真实 Claude Code 客户端 | 带 | 带 |

于是，OAuth 账号收到的请求请求头声称自己是 Claude Code，system 却不是，上游用 429 “Error” 拒绝。该提交的说明文档也写明“去除身份前缀后的真实上游接受情况仍需账号实测”。

另外，网关把这类 429 当成账号限流：先换账号，再等待后重试。同一个请求因此在 2 到 3 个账号上都失败，耗时约 5 秒，异常请求也被扩散到更多账号。

## 修复

1. **模板绑定的请求（积极伪装、canonical、第三方兼容、严格契约）一律发送网关模板的 system，不使用调用方的 system**（按用户决定）。这和客户端没带 system 时的兜底内容一致：模板规则改写照常执行，严格契约模式下去掉模板的缓存断点。
   - 积极伪装和第三方兼容模式恢复到 `4b35f9e` 之前的行为；canonical 模式和严格契约模式也改为如此，原来它们会发送调用方的 system。
   - 调用方 system 格式错误时仍返回 400，不会被替换后静默发出。
   - 直通路径（未绑定模板）仍保留调用方的 system，没带时才用兜底内容。
   - 代价：调用方自己的系统提示词（WorkBuddy 的指令、真实 Claude Code 携带的项目说明与环境信息等）不会到达模型。
2. **429 重试分流**：只有响应带 `retry-after` 或 `anthropic-ratelimit-*` 头时，才视为账号限流，继续换账号或等待重试。没有这些头的 429 直接返回给客户端，不再在其他账号上重试。

这样会与测评方的诉求冲突：模型会自称 Claude Code（INJ-02），调用方 system 不生效（E18）。给梧桐的回复中，CHG-F52-02 / CHG-H55-02 写的是“严格契约模式下贵方 system 将完整保留在该前缀之后”，**这一点已不再成立，需要修改回复**。

## 验证

- 新增 `server/test/oauth-identity-429.test.mjs`，共 3 项：四种策略下都发送模板 system、不含调用方内容，直通路径保留调用方 system；不带限流头的 429 只打一次上游；带 `retry-after` 或 `anthropic-ratelimit-unified-status` 的 429 仍会换到其他账号。前 2 项在 HEAD 上失败，修复后全部通过。
- 按新语义更新了 `gateway-contract-policy-sync.test.mjs` 和 `strict-contract.test.mjs` 中断言“调用方 system 优先”的用例。严格契约的第 5 个缓存断点用例改为在 messages 中放置断点。
- 基于当前工作区（含另一会话未提交的错误诊断改动）重建，运行网关、契约、错误诊断相关的 11 个测试文件共 98 项：仅有 6 项失败，与基线一致，均为既有的冻结差分失败和 ToolSearch 断言；新增和更新的用例全部通过。
- 没有连接真实上游。“改回模板 system 后上游接受”这一点根据修改前后的对照推断（`4b35f9e` 之前积极伪装模式一直发送模板 system），部署后需要用实际流量确认。
