# Key IP 白名单与 Claude OAuth 错误排查

日期：2026-11-09（Asia/Shanghai）。范围：baota 分支。未连接云服务器、未读取线上 OAuth 凭据、未执行真实 Claude 请求，未推送或部署。

## 结论与证据边界

Key 的 `ip_allowlist_mode=enforce` 检查的是 Gateway 实际识别的入站来源。New API 部署服务器 IP 可作为名单项，但只有其实际出口 IP 与名单一致时才能匹配；代理、NAT、IPv6 或额外反代可能改变识别结果。截图中的近期调用 IP 与名单相同，但历史请求统计不能单独证明某条当前请求的结果。

- 名单外来源：Gateway 在账号选择、上游请求之前返回 403，`block_reason=ip_not_allowed`、`block_source=gw`，不会给 OAuth 账号写入上游错误。
- 名单内来源：通过这道检查后继续原有账号调度与 Claude OAuth 校验。白名单通过不代表上游一定接受账号凭据。
- `OAuth authentication is currently not allowed for this organization.` 不是本项目白名单提示。模型调用处理会取上游 `error.message` 并写入账号 `error_message`，卡片可显示该历史错误。它表达当次上游组织 OAuth 访问被拒绝；不能仅凭文案认定封号、具体组织设置或当前是否持续失败。
- `Claude 信息读取失败，请检查凭据权限和代理` 来自账号资料/官方用量探测的统一错误。调度器将失败写入 `last_usage_error`，详情卡片也可展示它；与单次推理请求结果应分别核对。

本地受控 HTTP 对照：同一份组织拒绝响应，在白名单关闭与强制模式、名单内来源下均原样返回；名单外来源仅返回本地 `ip_not_allowed`，上游调用次数为零且账号记录未改。此实验验证代码路径，不代表在线重放了截图账号。

## 发现并修复的源码问题

1. `readClaudeObservation` 使用普通 `requestJson`，没有应用已有 `oauthRequestOptions`。因此官方用量/资料探测不会跟随配置的 OAuth cURL/uTLS 传输与账号模板对应的 OAuth 指纹，而 Token 交换/刷新走另一条配置路径。
2. 探测统一抛出一条泛化的 502，丢失上游状态、请求 ID 和可分类的错误类型，无法从页面区分组织策略、凭据拒绝、限流、网络错误或响应格式问题。

修复仅修改 `server/src/domain/claude-onboarding.ts`、`server/src/domain/integrations.ts`：

- 官方用量和资料 GET 使用已有 OAuth 传输、账号模板对应的 OAuth 指纹及控制面请求头。补齐 usage GET 的请求头顺序。
- 保留安全的 `upstream_status`、`upstream_request_id`、已知错误类型及 observation 种类，不直接转发未知 JSON/HTML 或凭据字段。
- 将组织拒绝、401、403、429、网络/超时、格式异常分开报告。实际组织拒绝仍然作为失败返回，不宣称能通过传输修复解除官方访问限制。
- Key 白名单保持原有强制校验；失败探测不会清空旧凭据、状态和用量。

## 验证

- 修复前专项 4 项：2 项通过，2 项失败，分别锁定诊断信息丢失和 OAuth uTLS 配置未应用。
- 修复后相关回归 51 项通过、0 失败：账号上号/刷新、推理、OAuth 配置、用量调度及专项诊断。
- 真实 Go uTLS 向受信任的本地 HTTPS 服务请求：项目原模板和 CLIProxyAPI OAuth 模板均成功。
- 从已提交 HEAD 加上述两处修复构建隔离 Docker 镜像，排除工作区其他并行认证改动；Node 22.22.3 容器专项 6 项全部通过，无跳过，包含真实内置 Go uTLS 测试。
- 后端严格 TypeScript 构建与 `git diff --check` 通过；新增测试由 Git 忽略。

本地证据：`/tmp/oauth-organization-before.log`、`/tmp/oauth-organization-final-tests.log`、`/tmp/oauth-organization-docker-build.log`、`/tmp/oauth-organization-docker-tests.log`。

要给截图中的具体请求做线上归因，还需匹配当次时间、Key、`client_ip`、状态码、`block_reason`、账号和上游错误。账号卡片“最近错误”可为历史缓存，不能替代当次请求日志。对组织问题需核对官方账号当前所属组织、OAuth 授权及官方访问状态；延长等待不会改变明确的组织权限拒绝。
