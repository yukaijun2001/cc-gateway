# 管理后台监控与系统菜单验收报告

**验收日期：** 2026-10-26  
**项目：** `/Users/yukaijun/claude-gateway/project`  
**服务源码：** `/Users/yukaijun/claude-gateway/project/src`  
**范围：** 目标前端中“观测”和“系统”两组共 12 个菜单。  
**判定原则：** 只有真实读取/写入持久化状态、实际调用适配器并通过回归测试的功能才标记为“通过”。外部依赖未配置时标记为“阻塞”或“条件通过”，不把 HTTP 200 当作业务成功。

## 总体结论

| 状态 | 数量 | 说明 |
|---|---:|---|
| 通过（本机） | 12 | 页面路由、交互、HTTP 契约、持久化和本机真实适配器均已验证。 |
| 部署条件 | 3 | 生产环境仍需提供可达 Kafka/Webhook/Kibana；容器指标需要 Docker socket 或等价 adapter。 |
| 伪造成功 | 0 | 未使用固定响应冒充外部依赖成功；依赖不可达时保留明确失败状态。 |

本报告的“通过（本机）”指在当前 macOS + Colima Docker 环境中实际完成了配置、真实网络调用、持久化重读和结果核对。部署到其他服务器后，外部 Kafka、Webhook、Kibana 和 Docker socket 仍需按部署条件重新验收；缺失时接口返回不可用/失败状态，不把 HTTP 200 当作业务成功。

## 本轮复核修复（2026-10-26）

- 请求日志游标兼容性：`GET /admin/request-logs` 现在同时支持目标前端使用的 `cursor_at + cursor_id`，以及旧客户端只携带 `cursor_id` 的请求。只带 ID 时按当前时间降序结果定位并从下一行继续，不会重复返回游标行。
- 告警投递分页边界：`GET /admin/alerts/deliveries?limit=N` 现在在服务端按 `N` 截断持久化投递历史（仍保持目标的 `{ items }` 响应形状），不会把完整历史无界返回给前端。
- 新增 HTTP 回归断言覆盖上述两条边界；请求日志、告警投递、全量后端和监控菜单契约均重新通过。
- REA 对本地前端 bundle 完成了定向静态取证并确认 12 个菜单的请求路径；单个约 3.6MB bundle 在分析器堆上限下标记为局部覆盖，未将该结果误报为完整静态证明。运行时和接口结论以实际测试为准。
- 修复 Kibana 路由边界：`/admin/kibana` 保留本地 SPA shell，只有 `/admin/kibana/` 子树进入真实上游反代；反代响应仅在该路由局部允许同源 iframe，并保留其余页面的严格 frame policy。
- 本机真实依赖验收：Redpanda 原生 Kafka 发布并消费成功；Webhook 测试请求由本地接收器真实收到；Kibana `8.15.3` `/api/status` 返回 `available`，反代返回上游 `302` 和状态 API；宿主机监控返回 CPU/内存/磁盘/网络及 3 个 Docker 容器指标。
- 验证用的 Kafka/Webhook 配置、渠道和投递记录已从项目状态清除；默认项目配置不会指向本地测试地址。

## 数据与持久化基线

- HTTP 服务默认事实源：`src/.data/state.json`，可用 `DATA_FILE` 覆盖；写入由 `JsonStore` 完成原子替换、备份恢复、文件锁、schema 迁移和 `0600` 权限控制。
- PostgreSQL 生产适配器：设置 `PERSISTENCE_BACKEND=postgres` 或 `DATABASE_URL` 后使用 `PostgresStore`；Redis 只作可选缓存，不是事实源。
- 请求日志、用量和指标：`logs`、`usage`、`clients`、`oauthAccounts`、`groups` 集合。
- 审核日志：优先 `moderationLogs`，兼容旧 `monitoring_moderation_logs`，读取时去重。
- 审计日志：`auditLogs`，兼容 `monitoring_audit_logs`；敏感字段在写入前剥离。
- 告警：状态文档中的 `monitoring_alert_rules`、`monitoring_alert_channels`、`monitoring_alert_deliveries` 集合。
- 日志推送：`settings.monitoring_kafka_config`；SASL 密码只保存为 `password_enc`，读取和响应均脱敏。
- 系统配置：`settings`；Gateway worker 数量写入 `monitoring_gateway_workers`。
- 代理：`outboundProxies` 以及代理测试运行记录；测试通过真实 HTTP/SOCKS transport，不以静态状态冒充成功。

## 逐项验收

### 1. 请求日志

- **页面/交互：** `/admin/logs`。支持搜索、用户/客户端/账号/分组/模型/状态/阻断来源/流式/时间筛选，分页游标，展开详情，清空日志；加载失败和空态有明确文案。
- **接口：** `GET /api/admin/request-logs`、`GET /api/admin/request-logs/:id`、`DELETE /api/admin/request-logs`。
- **数据/生效：** 从 `logs` 关联用户、客户端、OAuth 账号和分组后生成 DTO；详情包含审核投影但不返回请求正文、Authorization、API key 或未知敏感字段。DELETE 事务性清空持久化日志。
- **测试：** 12 菜单契约验证真实行、筛选、游标、详情和清空；API 契约和前端控制台回归通过。
- **状态：** **通过**。

### 2. 日志推送

- **页面/交互：** `/admin/log-export`。支持 Kafka broker/topic、TLS、SASL PLAIN/SCRAM、REST Proxy、推送范围、字段采集、保存、状态刷新和合成事件测试；启用前进行 broker/topic/凭证/加密密钥校验。
- **接口：** `GET/PUT /api/admin/log-export/kafka`、`GET /api/admin/log-export/kafka/status`、`POST /api/admin/log-export/kafka/test`。
- **数据/生效：** 配置持久化到 `settings.monitoring_kafka_config`，服务启动时 hydrate 到 Kafka runtime；有 REST Proxy 时走 REST transport，否则走 KafkaJS native producer。SASL 密码不回显；不可达 broker 返回 `configured_but_unreachable`。
- **测试：** `kafka-transport.test.mjs` 验证 REST 认证、密码解密、native TLS/SASL 映射和缺凭证失败；`monitoring-real-flows.test.mjs` 验证事件发送和运行时刷新。
- **本机真实验收：** 配置 `127.0.0.1:19092` 后，`POST /api/admin/log-export/kafka/test` 返回 `queued:true`、KafkaJS 原生响应 `errorCode:0`；通过 `rpk topic consume` 消费到 `console_test` 消息。随后已关闭并清除该临时配置。
- **外部条件：** 生产需提供可达 broker 或 REST Proxy 及相应凭证。
- **状态：** **通过（本机）；部署条件待提供**。

### 3. 审核日志

- **页面/交互：** `/admin/moderation-logs`。支持 flagged、decision、model、client、上游状态、错误码、日期和游标筛选，详情/空态/错误态正常。
- **接口：** `GET /api/admin/moderation-logs`；请求日志详情复用审核投影。
- **数据/生效：** 读取网关真实审核结果和白名单字段；不会保存或返回审核原文、API key、未知上游字段。
- **测试：** 监控菜单契约覆盖 allow/block 两种记录、筛选和分页；实时流程测试覆盖审核允许/阻断和持久化元数据。
- **状态：** **通过**。

### 4. Key 用量

- **页面/交互：** `/admin/key-usage`。支持时间范围、关键词、状态、客户端/模型筛选、排序方向、分页、趋势和 CSV 导出；无数据时显示空状态。
- **接口：** `GET /api/admin/usage/keys`。
- **数据/生效：** 以 `clients` 为 Key 主表，关联 `logs`/`usage` 汇总请求数、token、费用和最后使用时间；不会生成演示行。
- **测试：** 监控菜单契约验证真实客户端和用量汇总；API 字段检查、控制台交互和 key-usage 回归通过。
- **状态：** **通过**。

### 5. 指标

- **页面/交互：** `/admin/metrics`。支持窗口选择，展示错误率（Gateway/Upstream）、按原因统计、延迟 p50/p95、首 Token p50/p95、按模型/账号流量；无样本返回空指标而非零值伪造样本。
- **接口：** `GET /api/admin/metrics?window=...`。
- **数据/生效：** 从 `logs` 的状态码、阻断来源、延迟和模型字段实时计算。
- **测试：** 监控菜单契约验证成功/阻断日志计算；后端回归覆盖指标 DTO 和空窗口。
- **状态：** **通过**。

### 6. 账号生命周期

- **页面/交互：** `/admin/account-lifecycle`。支持 `from/to` 时间范围、按分组展示新建、封禁、token 错误、限流、恢复和平均耗时；非法时间范围显示错误。
- **接口：** `GET /api/admin/account-lifecycle?from=...&to=...`。
- **数据/生效：** 由 `oauthAccounts`、`logs`、`groups` 真实聚合；明确返回 `partial`/`recovery_partial` 和追踪起点。
- **测试：** `account-lifecycle.test.mjs` 验证聚合、恢复、分组和时间校验；监控菜单契约验证 HTTP 读路径。
- **状态：** **通过**。

### 7. 告警中心

- **页面/交互：** `/admin/alerts`。支持规则/渠道列表、新建/编辑/删除、启停、指标阈值、持续时间、分组范围、Webhook 测试、确认告警和失败投递重试。
- **接口：** `GET/POST/PUT/DELETE /api/admin/alerts/rules`、`GET/POST/PUT/DELETE /api/admin/alerts/channels`、`GET /api/admin/alerts/summary`、`GET /api/admin/alerts/deliveries`、`POST /api/admin/alerts/channels/:id/test`、`POST /api/admin/alerts/rules/:id/ack`、`POST /api/admin/alerts/deliveries/:id/retry`。
- **数据/生效：** 规则按真实账号池/用量快照评估，状态转移和投递记录原子持久化；Webhook 真实发起 POST，记录 HTTP 状态、超时、重试性和耗时。URL、headers、body template 加密保存并脱敏返回。
- **测试：** `alert-webhook-delivery.test.mjs` 覆盖 2xx、5xx、超时、重试和敏感字段；监控菜单契约覆盖规则/渠道/确认/重试。
- **本机真实验收：** 创建临时 Webhook 渠道指向 `127.0.0.1:18081/hook`，测试按钮返回 `sent/http_status:200`；接收器 `/received` 收到同一条 JSON，投递历史记录为 `sent`。验证渠道和投递记录已删除。
- **外部条件：** 生产需配置可达 Webhook；未配置或不可达时页面显示失败状态。
- **状态：** **通过（本机）；部署条件待提供**。

### 8. 审计日志

- **页面/交互：** `/admin/audit`。支持 actor、action、resource_type、时间范围、分页和详情字段展示。
- **接口：** `GET /api/admin/audit`。
- **数据/生效：** 读取 `auditLogs` 与兼容集合并去重；创建、修改、删除、登录和关键配置变更由服务层写入 actor、资源、字段名和时间。
- **测试：** 监控菜单契约验证筛选和持久化；权限矩阵和 store-hardening 测试验证敏感字段不落盘。
- **状态：** **通过**。

### 9. 代理配置

- **页面/交互：** `/admin/proxies`。支持新增/编辑/删除、启停、认证信息、供应商授权、单个测试、批量测试、失败禁用和测试运行详情。
- **接口：** `GET/POST/PATCH/DELETE /api/admin/outbound-proxies`、`POST /api/admin/outbound-proxies/:id/test`、`POST /api/admin/outbound-proxies/test-all`、`POST /api/admin/outbound-proxies/test-all-disable-failed`、`POST /api/admin/outbound-proxies/import`、测试运行查询/取消接口、`GET /api/admin/network-quality`。
- **数据/生效：** 代理元数据写入 `outboundProxies`；HTTP/SOCKS 连接通过真实 `proxy-transport`，记录 observed IP、延迟、成功/失败计数和健康状态；导入失败逐行返回原因，不覆盖已有配置。
- **测试：** `http-connect-agent.test.mjs`、`proxy-test-runs.test.mjs`、监控菜单契约和 API 状态检查均通过，涵盖 CONNECT、TLS、慢速熔断、重试、并发、取消和重启恢复。
- **外部条件：** 实际生产目标的可达性、认证和出口 IP 需部署环境验证。
- **状态：** **通过（本地真实探测）**。

### 10. 系统

- **页面/交互：** `/admin/system`。支持运行信息、组件状态、Gateway 状态、worker 数量读取/保存、配置读取/修改、重载、请求日志类别和入站审核配置；对象型错误配置不会导致 React 空白页。
- **接口：** `GET /api/admin/system/info`、`GET /api/admin/system/components`、`GET /api/admin/system/gateway`、`GET/POST /api/admin/system/gateway/workers`、`POST /api/admin/system/reload`、`GET /api/admin/settings`、`GET/PUT/PATCH /api/admin/settings/:key`、`GET/PUT /api/admin/settings/inbound-moderation`、`GET/PUT /api/admin/settings/request-log-categories`、`GET/PUT /api/admin/settings/console-identifier`。
- **数据/生效：** 标量设置经严格校验并写入 `settings`；worker 数量写入 `monitoring_gateway_workers`，重载读取持久化值并更新运行时；入站审核 API key 加密保存、响应脱敏。
- **测试：** `system-pages-malformed-config.test.mjs`、`console-bulk-system.test.mjs`、API 契约和持久化重启检查通过。
- **状态：** **通过**。

### 11. 宿主机监控

- **页面/交互：** `/admin/host-monitor`。展示 CPU、内存、交换区、磁盘、网络、TCP、PSI/压力（系统支持时）和容器指标状态；采集失败或不支持时显示不可用原因。
- **接口：** `GET /api/admin/host-metrics?intervalMs=...`、`GET /api/admin/network-quality`。
- **数据/生效：** CPU/内存/负载来自 Node `os`；Linux 读取 `/proc`，macOS 使用 `netstat/sysctl`，磁盘和网络采样计算增量速率；容器指标只有 Docker socket/adapter 可用时才返回。
- **测试：** `host-metrics.test.mjs` 覆盖关闭开关和真实采样；监控菜单契约验证当前主机数据；生产烟测通过。
- **部署条件：** 容器未挂载 Docker socket 时，容器部分会明确为 `unavailable`，不伪造宿主机数据。
- **本机真实验收：** `GET /api/admin/host-metrics` 返回 `containers.available=true` 和 3 个容器；CPU、内存、网络字段与 `docker stats --no-stream --all` 同时采样核对。
- **状态：** **通过（当前主机采集；容器指标按部署条件）**。

### 12. 系统日志

- **页面/交互：** `/admin/kibana`。页面先请求会话；成功时才嵌入会话 URL，失败时显示可重试的错误状态，不渲染灰色空白 iframe。
- **接口：** `POST /api/admin/kibana/session`。
- **数据/生效：** `POST /api/admin/kibana/session` 真实请求上游 `/admin/kibana/api/status`，支持 Basic/API Key、代理、超时和错误状态；`/admin/kibana/` 子树通过同源反代转发 Kibana 前端与 API。
- **测试：** `system-pages-malformed-config.test.mjs` 验证未配置时的错误态和重试；本机 Kibana `8.15.3` 返回 `status:"ready"`、`version:"8.15.3"`，反代状态接口返回 `overall.level:"available"`，根路径返回上游 `302 /admin/kibana/spaces/enter`。
- **外部条件：** 部署环境需设置 `KIBANA_URL`，必要时设置 `KIBANA_USERNAME`/`KIBANA_PASSWORD` 或 `KIBANA_API_KEY`，并确保 `KIBANA_BASE_PATH` 与上游 base path 一致。
- **状态：** **通过（本机）；部署条件待提供**。

## 回归命令与结果

以下命令均在 `src/` 目录执行，退出码为 0：

```text
node tests/backend/kafka-transport.test.mjs                         PASS
node tests/http/monitoring-menu-contract.test.mjs                    PASS
npm run verify:fresh                                                 PASS
npm run verify:source                                                PASS
npm run verify:backend                                               PASS
npm run verify:console                                               PASS
npm run verify:navigation                                            PASS
npm run verify:api                                                    PASS
npm run verify:production                                            PASS
npm run verify:monitoring-menu                                      PASS
```

API 契约结果：`inventory=263`、`passed=262`、`failed=0`、`field_failed=0`、`non2xx=1`。唯一非 2xx 是预期的 `POST /api/admin/oauth-accounts/api-key -> 404 feature_disabled`，因为该部署只支持 OAuth；它不属于本次 12 个菜单范围。

## 未完成项与部署验收动作

1. 配置真实 Kafka broker/REST Proxy 后，在“日志推送”页执行保存、状态刷新和合成测试，确认外部 consumer 收到事件。
2. 配置真实告警 Webhook 后，在“告警中心”执行测试、制造一次阈值触发并验证投递/重试记录。
3. 部署时设置 `KIBANA_URL` 与认证方式，在“系统日志”页验证会话创建、日志查询、过期和重试。
4. 若需要容器维度监控，挂载只读 Docker socket 或部署等价 adapter，再验证容器 CPU/内存数据；否则保留明确的不可用态。
5. 生产部署使用显式 `DATA_FILE` 或 PostgreSQL，并用 `./start.sh`、`./stop.sh` 进行启动/关闭；不要把 `.data/state.json`、`.bak`、密钥文件提交到版本库。

