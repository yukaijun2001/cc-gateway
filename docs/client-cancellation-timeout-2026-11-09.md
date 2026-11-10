# CLIENT_CANCELLED 归类与 10 分钟等待修复

范围：`baota` 分支，控制台总览/请求日志/监控统计、推理连接生命周期、Docker 与 Nginx。2026-11-09（Asia/Shanghai）。尚未推送或部署。

## 已验证的原因

1. `inferenceAbort` 监听请求 `aborted` 和未完成响应的 `close`，发生时将请求记为 `client_cancelled` / 499。这里的调用方是网关连接的另一端，可能是 New API、反向代理或最终客户端；代码不能仅凭关闭事件判断是哪一层主动取消。
2. 旧日志捕获逻辑根据“是否已收到上游响应”设置 `block_source: up`。即使真实原因是调用方断开，仍会显示成“上游”。
3. 总览以 `blocked || block_reason` 计数；取消日志虽然 `blocked: false`，但带有 `block_reason: client_cancelled`，仍被纳入“最近被拦截”。
4. Nginx 的 `/v1/` 使用 960 秒保护，而 `/api/v1/` 落入普通 API 的 120 秒配置。等待超过后者的限制时，Nginx 会结束连接，Gateway 也可能看到调用方断开。真实 Nginx 1.27.5 容器实验已复现该差异；不能据此认定截图中的 `mg3` 必然使用了这个路径。

没有取得目标服务器对应时段的请求明细、New API 日志和 Nginx 日志，因此尚未确认截图中每次连接关闭的直接触发者。没有调用真实 Claude，没有修改线上配置或数据。

## 修复

- 取消日志统一记为 `status: cancelled`、499、`block_source: client`、`block_reason: null`，继续保留错误原因、延迟、请求/账号标识。
- 新日志记录 `client_disconnect_event`、`cancellation_phase`、`upstream_http_status`、重试次数及已测得的首内容时间。
- 用户总览、管理总览、用量桶和监控指标不再将取消请求计入拦截或上游错误；请求日志仍然可见，界面显示“调用方断开”，支持按来源和状态筛选。
- 历史大小写取消码与 499 记录在读取时做兼容投影；原始数据库记录、历史用量和金额不改写。真正的策略拦截和上游错误继续保留。
- Nginx 两个推理路径匹配相同配置；普通管理 API 不延长。
- 响应头等待、流式无数据等待、整次请求上限默认都是 `600000` 毫秒；总上限包含重试及重试等待。TCP/代理/TLS 建连默认仍为 `30000` 毫秒。
- Nginx 外层保持 960 秒，确保网关先按 600 秒总上限终止并返回明确原因；这是外层保护值，不把业务总预算延长到 16 分钟。
- 安装器将 `.env` 中缺失/空值/旧默认值 `120000` 迁移至 `600000`，保留其他显式自定义值。更新配置后必须重新创建 Gateway 和现有账号 Worker；部署脚本已有该流程。
- Compose 从持久化 `.env` 固定读取推理超时，避免 shell 中残留环境变量覆盖。cURL、uTLS、账号 Worker 与 HTTP 路由的默认值同时统一。
- New API、宝塔前置反代或最终客户端可能仍有独立超时，需要在其实际配置中对应调整；网关不能让已经断开的调用方恢复等待。

## 可重复证据与验收

取消复现：本地真实 HTTP 流式请求读取首段后关闭，使用真实 Gateway 写入日志，再读取实际 Dashboard API。

| 项目 | 修复前 | 修复后 |
| --- | --- | --- |
| 日志状态 | cancelled / 499 | cancelled / 499 |
| 来源 | up | client |
| 原因字段 | block_reason=client_cancelled | error_message=client_cancelled，block_reason=null |
| Dashboard 拦截数量 | 1 | 0 |
| 最近被拦截 | 包含取消记录 | 不包含，正常请求日志仍保留 |
| Nginx 延迟响应实验 | `/v1/messages` 200，`/api/v1/messages` 504 | 两个入口均 200，无提前断连 |

Nginx 实验将生产配置中的 960/120 秒同比缩为 4/1 秒，令上游延迟 1.5 秒，验证实际 location 匹配和连接关闭行为；不是在线等待 10 分钟的实测。10 分钟边界通过可控时钟测试：超过 120 秒仍等待，600 秒触发总超时。

最终结果：

- 后端严格 TypeScript 构建通过。
- 前端构建通过，单 JS/CSS Bundle、1742 条 CSS 声明及 58 项 `@property` 等价检查通过。
- 全量后端 298 项：296 通过、0 失败，2 项因专用数据库变量未设置跳过。
- Docker Node 22.22.3 + 隔离 PostgreSQL：8 项全部通过，含上述 2 项、取消写入及控制台分类、六角色、受控推理计费和跨实例会话限额。
- 真实 cURL/uTLS 本地传输、响应头/无数据/总超时分离、重试与资源释放测试通过。
- BLA 认证构建、运行时和篡改拒绝检查通过；没有降低已有认证加固。
- Nginx 容器双路径实验、Compose 配置、部署脚本语法、差异格式检查通过。

本地证据：`/tmp/client-cancel-before.log`、`/tmp/client-cancel-nginx-before3.log`、`/tmp/client-cancel-nginx-after.log`、`/tmp/client-cancel-full-tests.log`、`/tmp/client-cancel-docker-tests.log`。本地回归测试与日志不提交 GitHub。

本次测试容器、隔离数据库、匿名卷、测试网络及本轮新建/拉取的测试镜像已删除；原有其他镜像和共享构建缓存保留。修改仅在 baota 工作区，main 未改动。
