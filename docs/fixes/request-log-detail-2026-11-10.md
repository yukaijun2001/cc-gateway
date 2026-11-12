# 请求日志详情修复（2026-11-10）

后续默认模式修复见 [2026-11-12 记录](request-log-detail-default-2026-11-12.md)。下文保留当时实现与验证情况；未配置时的默认值现已由 `basic` 调整为 `always`。

## 已确认原因

前端详情面板已经读取入站头、入站体、出站头、改写后的出站体、上游响应头和响应体，但网关原来只保存状态、Token 与耗时等摘要，没有采集这些报文。已有的 `request_log_detail_mode` 设置也没有接入推理链路。

界面另外把两个空值相等当作“与入站相同”，把无诊断的非流式请求显示成“旧记录”。详情查询则先读取全部日志再找 ID，直接补存正文会拖慢列表及业务库事务。

## 实现

- `server/src/domain/request-detail.ts`：有界请求级采集器。入站在参数修正前快照；出站在 OAuth、客户端身份与请求头合并后快照。保存实际请求、响应、账号、Key 对应调用组、会话、方法、路径、根 trace 和改写模式。
- `server/src/domain/claude-gateway.ts`：接入 Native、Docker、JSON、SSE、count_tokens、上游错误与网关拦截。网关拦截保存实际返回的错误对象，不假装收到上游响应。
- SSE 在正常消费数据时旁路采集，不预读、不额外 tee、不改变客户端流内容。保存终止状态、message_stop、最后事件、首末数据块时间和读写字节。缺少终止帧标记 incomplete；取消和上游失败保持区别。
- `server/src/db/migrations/007_request_log_details.sql`：增加独立详情表及 trace 查找索引，按请求日志 ID 外键关联，日志删除时级联删除详情。不清空已有数据库。
- `server/src/db/repository.ts`、`server/src/domain/adapters.ts`：日志摘要和详情在同一事务保存；正文不进入历史窗口、列表或全库业务快照。详情按 ID/trace 定位，另一个实例或重启后仍可读取。
- `server/src/domain/monitoring-api.ts`：返回实际保存的详情，直接 handler 也明确检查平台管理员权限。修复账号名被占位符遮盖、选中组未优先采用 Key 实际组的问题。
- `server/src/services/backend-service.ts`、`server/src/runtime/gateway-runtime.ts`：普通用户日志和列表不携带详细报文。
- `src/pages/admin-logs/admin-logs.tsx`：保留布局样式，修复空报文显示“与入站相同”；明确说明基础模式、仅错误模式、旧数据、截断。非流式显示“非流式请求”，未知关系不再冒充 child，显示实际改写模式。

## 设置与边界

在 **超管 → 系统 → 请求日志详情** 保存后，对后续请求生效，无需进程重启。

| 设置 | 实际行为 |
| --- | --- |
| basic：仅基础日志 | 保存方法、路径、账号、分组、状态及流诊断，不采集正文。保持项目原默认。 |
| always：始终记录详细日志 | 成功和错误都保存有界、脱敏的报文。 |
| errors_only：仅错误详细 | 成功留摘要；错误、取消、不完整流保存详细内容。 |
| errors_only_no_success | 成功不保存请求日志，但仍记录独立用量、费用与额度，不能漏计费。 |
| full：完全详细 | 保持脱敏，使用更大的有限采集上限。 |

普通详细模式每个大字段上限 128 KiB，full 为 512 KiB，另限制 JSON 深度、节点数和尝试记录数。截断有说明。Authorization、Cookie、API Key、代理认证、内部 Worker 凭据、图片 base64 和签名被隐藏。SSE JSON 同样逐帧脱敏；不完整采集帧不保留可能泄漏的半截签名。日志操作不改写真实推理内容。

历史未采集的报文无法补回。Docker 上游响应头以 Worker/Controller 实际转发的字段为准，并非完整 TLS 抓包。重试保留有限尝试摘要；面板显示最后一次实际出站与对应响应。

## 验证

- 端到端测试先在原代码出现 5 项失败，再修复通过：报文未保存、流终态缺失、配置无效、直接 handler 权限缺口及成功日志开关无效。
- 严格后端 TypeScript 构建通过。
- 完整服务端回归 393 项：376 通过、17 项专用环境未配置跳过、0 失败。旧差分只剥离新增详情元数据，保留 HTTP 字节、用量、倍率和租约比较。
- 原有业务回归 83 项通过。
- 前端生产构建通过，保持单 JS/单 CSS。CSS 等价检查 1742 条声明、58 个 @property 通过，CSS 内容 hash 未变化；没有擅自分包。
- 生产 Docker（Node 22.22.3）详情、PostgreSQL 持久化、模式开关、截断脱敏、Native/Docker、协议与模型回归 49 项通过，无跳过。
- 生产镜像另执行 PostgreSQL 六角色 HTTP、实际计费、跨实例并发与会话测试，2 项通过。
- PostgreSQL 确认正文不在 request_logs.extras 或历史/全库快照；另一 Store 能用 ID、trace 读取，无关写事务不丢详情，删除日志级联删除详情。
- 本机真实控制台登录、打开 `/admin/logs` 行、展开出站体，验证六个详情面板、POST 路径、真实账号/分组、非流式标签与脱敏。截图：`/tmp/cc-request-detail-verified.png`。界面使用独立本地应用及受控上游的真实接口，没有前端模拟响应。
- 没有调用真实 Claude 付费推理，没有连接或修改云服务器。测试保持 Git 忽略，不进入生产镜像。

## 部署状态

仅本地 baota 工作区，保留此前未提交修复。**尚未推送 GitHub、尚未部署云服务器。** Docker 启动按现有迁移机制应用 007，无需卸载、清库或删除原数据卷。发布后选择所需详细模式并发起新请求，旧日志保持原始状态。
