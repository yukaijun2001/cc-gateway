# 容器化实测报告

**验证日期：2026-10-26 至 2026-10-27，Asia/Shanghai。** 已实际构建、启动、默认卸载并重新部署本地容器栈，验证 PostgreSQL、Redis、Kafka、Webhook、Elasticsearch/Kibana 和 Docker 只读指标链路。五个指定账号可登录，重装后标识与角色关系保留。下述结论仅覆盖已执行的测试，**不是“所有接口及全部业务均已完成”的声明**。

本报告保留历史验证批次：第 1–3 节的基础设施/菜单证据来自 10 月 26 日容器验收；账号 Docker runtime、uTLS、SMTP 的实现与验证在第 4–5 节单列；10 月 27 日指标、Kafka 加密和授权配置修复在第 7 节单列。历史截图、镜像 ID、容器数量和测试计数不表示后续重建镜像也已执行所有相同操作。出口代理按本轮要求不作修改或生产排障。

[ACCEPTANCE.md](ACCEPTANCE.md) 继续作为后续服务器部署的空白验收模板；本文件记录本次结果，不把模板中的“未执行”批量改为通过。

## 1. 环境与证据

| 项目 | 实际环境 |
| --- | --- |
| 宿主环境 | macOS；隔离 Colima context `colima-gateway-verify` |
| 容器内核/架构 | Linux VM，arm64，2 CPU、6 GiB 内存 |
| Docker / Compose | Docker 29.5.2 / Compose 5.6.0；本机使用 `docker-compose` fallback |
| 应用 Node | 22.23.4 |
| Compose 项目 | `claude-gateway-e2e` |
| 配置 | `docker/.env.verify`；不在本报告复制 secret 内容 |
| 本地入口 | `http://localhost:18080` |
| 基础设施验收批次镜像 ID（历史） | `sha256:4fd4e6fc88a05b4a51b19cc712431dc0ee112d2108e784b473314bc515ae78ea`；不是本轮新增功能重建后的最终镜像标识 |
| 10 月 26 日收尾镜像 ID（历史） | `sha256:1a864305db4eba81b7e0597b5ea39e2d4f3f24ed1f19e5425e0167b49a36ccd7`；该批次已执行真实 installer 重建、健康等待和部署验收；不是 10 月 27 日修复后的镜像 |
| 云部署差异 | 云服务器 x86_64、真实公网域名及 HTTPS 证书签发未测试 |

可随项目保留的脱敏证据：

- [部署验收输出](evidence/deployment.txt)：五角色登录、PG/Redis、Kafka ACK、Kibana 权限、菜单读取和清理。
- [真实观测链路输出](evidence/live-observability.txt)：Webhook 收件、唯一 access 日志入库、Kibana data view、Docker 实际采样。
- [持久化与适配器记录](evidence/persistence-and-adapters.txt)：默认卸载/重装、PG 恢复、Redis cache、Kafka 原生发送。
- [Kibana Discover 截图](evidence/kibana-discover.png)：浏览器查看实际 HTTP access 文档；截屏时显示 440 条记录。
- [容器监控截图](evidence/container-monitor.png)：浏览器查看容器列表及实际采样指标。
- [本轮 SMTP 安全与表单回归](evidence/smtp-security.txt)：真实本地 TLS/STARTTLS、证书/认证拒绝、密码持久化、OTP/邮件告警和表单交互；不含生产凭据。
- [本轮最终回归摘要](evidence/runtime-final-regression.txt)：构建及14组命令通过、API 263项结果、runtime 21项和TLS证据。
- [本轮真实 Docker 三组测试](evidence/runtime-live.txt)：真实生命周期、推理传输、管理handler持久化及资源清理3/3通过。
- [本轮最终部署验收](evidence/runtime-deployment.txt)：最终镜像下五角色、PostgreSQL/Redis/TLS、Kafka、Kibana和菜单契约及清理通过。
- [本轮最终观测与后台告警](evidence/runtime-observability.txt)：最终镜像下真实Webhook收据、唯一ES日志、Kibana data view、12容器采样、后台规则触发、ACK后三个tick无重复及临时记录清理通过。

本轮临时原始测试记录包括 `/tmp/claude-container-install-live3.log`、收尾重跑 `/tmp/claude-container-install-final.log`、`/tmp/claude-container-live-observability-final.log`、`/tmp/claude-container-backend-postfix.log`、`/tmp/claude-container-api-postfix.log`、`/tmp/claude-container-console-final.log`、`/tmp/claude-container-services-complete.log`、`/tmp/claude-container-purge-proof.log`。这些临时文件不是部署依赖，也不保证长期保留；报告只摘取测试结论，不复制业务响应或凭据。

## 2. 已实际完成的容器验证

| 项目 | 实际操作与结果 | 状态 |
| --- | --- | --- |
| 构建与安装 | 执行一键安装、镜像构建、Compose 健康等待；最终部署验证程序全部检查通过并完成临时数据清理 | 通过，限当前 arm64 本地环境 |
| 五个账号 | 平台管理员、供应商管理员、普通供应商、观察员、普通用户均实际登录；Kibana 的平台管理员权限边界通过 | 通过 |
| PostgreSQL | HTTP 配置写入后直接 SQL 核对，再通过 API 读取；配置和账号状态来自 PostgreSQL | 通过 |
| Redis | 真实 SET/GET，临时 key 清理；另检查实际 host-metrics cache 中 hostname/scope 快照，测得 TTL 996 ms | 通过 |
| 默认卸载/重装 | 实际删除并重建 `claude-gateway-e2e` 容器/网络，保留数据卷与 secrets；API/PG setting marker、无 TTL 的 Redis marker、五账号 ID 与角色关系保持一致且无重复 | 通过 |
| 验收标记清理 | 持久化 run `488e34a6-ada8-4934-8247-0baca61d0d90` 校验后，仅删除匹配 UUID 的临时标记，清理验证通过 | 通过 |
| PG 逻辑备份恢复 | 实际 `pg_dump`，向临时独立数据库执行 `pg_restore`；状态与至少五个账号恢复成功，临时数据库已删除 | 通过，限同版本本机逻辑恢复 |
| 清空卸载范围 | 对独立一次性项目 `claude-gateway-purge-proof` 的两个带 Compose label 测试卷执行 `--purge`，测试卷删除成功；当前 e2e PG/Redis 卷保留 | 通过，未清空正在验收的业务栈 |
| 本地 Kafka REST | 初始化缺失 topic 后，真实 REST 发布得到有效 partition/offset ACK，成功计数增加 | 通过 |
| Redpanda 健康匹配修复 | 健康检查从匹配 `Healthy` 改为严格匹配 `^Healthy:[[:space:]]+true[[:space:]]*$`，避免 `Healthy: false` 误通过；最终 installer 重新执行并全部检查通过 | 通过 |
| 本地原生 Kafka | Kafka 协议真实 produce 获得 partition 0 / offset 2；另完成消费读取 offset 0。消费与原生发送是两项独立证据，不将两个不同 offset 声称为同一条消息 | 通过，限内置 broker |
| Webhook 渠道测试 | 保存临时渠道、重新读取、实际 POST，receiver 中匹配 run/event ID；清理渠道/投递记录并撤销会话 | 通过，限本地测试 receiver |
| 后台告警调度 | 不调用 rules/summary GET 触发计算；真实空组规则由后台 timer 进入 firing，PG 投递记录为 sent，receiver 收到对应 event_id；ack 后两个 10 秒 tick 无重复投递 | 通过，限本地场景 |
| 后台告警清理 | run `scheduler-f13d5b4c-2c0a-40e1-9679-b1246e7b3669`；仅清理本次唯一 group/rule/channel/delivery 并撤销会话 | 通过 |
| 日志索引 | 产生唯一 HTTP access 请求，Elasticsearch 只出现一条匹配文档，字段不含 Authorization/Cookie/body；Kibana data view 匹配该索引 | 通过 |
| Kibana 浏览器 | 认证反代和资源加载正常；Discover 中看到实际请求日志，匿名及非平台角色访问被拒绝 | 通过，限内置配置 |
| Docker 指标 | 通过只读 Engine adapter 实际采 CPU/内存，两次网络计数计算速率；记录时有 11 个运行容器；标明 container/VM 范围 | 通过，非物理宿主机完整监控 |
| 默认模板 | 容器首次初始化包含 claude-code 2.1.280 CC 模板及指定 TLS YAML，Sidecar 从 PostgreSQL 读取相同配置 | 通过，配置存在不代表 TLS 指纹仿真 |

本地观测 run 为 `observability-29ff8946-7071-4ed7-97b4-d1c1d5b84d19`。实际 access 日志与 receiver 收据保留在各自持久卷，临时业务配置和会话已清理。

## 3. 十二个菜单验收结论

十二个菜单均已在浏览器导航，未出现空白页；这只证明页面能够渲染。下表将自动化交互/契约测试、真实容器操作和仍需外部条件的完整验收分开记录。**“范围内通过”只指本行已列明的操作；“完整验收阻塞”表示仍不能宣称该菜单全部业务可用。**

| 菜单 | 页面与交互证据 | 后端、真实来源与已生效操作 | 已修复/验证范围 | 当前状态及剩余条件 |
| --- | --- | --- | --- | --- |
| 请求日志 | 浏览器可进入；日志查询/字段/过滤自动化检查通过 | 管理 API 读取通过；日志开关、审核元数据和 count_tokens 记录有后端测试；真实 HTTP access 已走 ES/Kibana | 验证记录与真实 HTTP 事件一致；不把 access 日志当作 Claude 推理用量日志 | 范围内通过；完整验收阻塞：尚无本轮真实 Claude 推理及对应请求/用量日志 |
| 日志推送 | 页面可进入；配置校验、保存/读取、敏感字段保护测试通过 | 内置 REST 与原生 broker 均真实发布 ACK；主题初始化、计数增长与消费读取已验证；配置在 PG | 修复本地 REST 缺失 topic 导致 `error_code:3`、`offset:-1`；one-shot 初始化保留已有消息 | 内置链路范围内通过；生产外部 broker/REST、TLS/SASL及其消费方未测 |
| 审核日志 | 页面可进入；空态/读取契约通过 | 真实业务记录模型；allow/block、持久化 metadata、开关由自动化测试覆盖 | 未用演示数据填充空列表；测试环境有审核事件与日志对应验证 | 范围内通过；完整验收阻塞：生产审核策略/上游真实事件未验证 |
| Key 用量 | 页面可进入；summary/timeline/logs/model/cursor 等测试通过 | 用量聚合来自请求数据；JSON/SSE cache 统计、结算、窗口等后端测试通过 | 保持真实无数据时空态/零统计，不生成假的调用数据 | 范围内通过；完整验收阻塞：需真实 Key/OAuth/额度与模型请求验证 token/cache |
| 指标 | 页面可进入；10 月 27 日新增页面组件测试覆盖刷新、三个窗口、空态、错误提示与过期响应隔离 | `/admin/metrics` 聚合实际请求日志；通过完整 Gateway HTTP 请求及隔离 PostgreSQL 表核对计数、耗时、TTFT、错误和重启持久化，详见第 7 节 | 修复 1h 窗口、首内容时间、错误落日志、账号名称与读库失败伪装零数据；没有历史 TTFT 时保持无样本 | 自动化及本地容器范围内通过；真实 Claude 和实际云服务器仍需有效账号与流量验证 |
| 账号生命周期 | 页面可进入；分组/聚合/恢复/校验测试通过 | 来自账号状态与日志；数据库持久化、状态转换由后端测试覆盖 | 验证已有事件模型与真实状态聚合，不填充虚构事件 | 范围内通过；完整验收阻塞：本轮未导入生产 Claude 账号走完生命周期 |
| 告警中心 | 页面可进入；渠道保存/读取、凭据保护、投递查询、ack 测试通过 | 临时真实规则由后台 timer 触发，PG 保存 sent，receiver 收到 event_id；ack 后两 tick 无重复；单元/HTTP 测试含失败和重试 | 后台调度无需打开页面/GET 驱动；投递先检查真实 HTTP 结果；收据不保存认证头/任意正文 | 本地完整链路范围内通过；生产通知地址、认证、接收平台最终展示未测 |
| 审计日志 | 页面可进入；读取、权限、敏感字段测试通过 | 业务操作审计来自真实操作与 PG；本次配置/渠道等写操作已执行 | 监控菜单测试覆盖持久化与敏感信息保护 | 范围内通过；尚未逐一手工操作所有筛选控件及全部业务操作组合 |
| 代理配置 | 页面可进入；创建/修改/保存/测试任务、失败持久化、取消/并发测试通过 | 本地 HTTP CONNECT fixture 验证真实连接和失败；接口配置/任务来自 PG | 验证 LF-only CONNECT、TLS upgrade、错误结果、绑定/容量/回滚；失败不冒充连接成功 | 范围内通过；完整验收阻塞：生产代理出口、认证与真实 Claude 上游未测 |
| 系统 | 页面可进入；异常 settings 对象不再导致白屏；配置写/读/重启测试通过；本轮新增 SMTP 表单交互测试通过 | HTTP→PG→HTTP实测；默认卸载/重装后设置仍在；组件状态来自真实依赖；账号独立 Docker runtime 已实现并另有本地 daemon 生命周期证据 | 配置保存/读取、权限、重启默认值、SMTP TLS 与加密持久化；runtime 切换/归档/停用清理与失败关闭有自动化回归 | 配置/组件/本地 runtime 范围内通过；云上 runtime、生产 SMTP 与真实推理仍需验收；任意 Gateway 多进程编排未实现 |
| 宿主机监控 | 页面可进入；容器列表截图及实时字段正常 | Docker Engine CPU/内存/网络实际采样，Redis cache 实测；container/VM scope 明确 | 只读 API 允许列表；缺失指标不伪装为已采集；不将 VM 计数解释为 macOS 物理机 | 容器监控范围内通过；物理宿主机全部硬件指标需额外 exporter/权限，未测 |
| 系统日志 | 页面/iframe/Discover 实际打开；认证与 CSP 自动化测试通过 | Gateway access JSONL→indexer→ES→Kibana，唯一请求文档仅一条；健康和 checkpoint 实际工作 | 修复 base path/iframe CSP/反代，使资源真实加载；ACK 后推进 checkpoint | 内置 access 日志范围内通过；全部服务 stdout/stderr 汇聚、外部 Kibana/ES 未实现或未接入验证 |

## 4. 自动化测试结果及解释

| 测试组 | 实际结果 | 覆盖边界 |
| --- | --- | --- |
| 基础设施批次 `verify:backend` + `verify:auth` | postfix 运行完成、全部通过 | 含路由/身份并发、五角色边界、业务存储、用量、OAuth、代理、告警、监控、认证方式；部分外部依赖使用测试 fixture |
| 基础设施批次 `verify:console` | 全部通过；其中实际 HTTP 交互 141 条断言、56 种 route/method 请求 | 包含账号页面/详情、批量系统编辑、模板、YAML 编辑、系统异常配置渲染；不是本轮对目标站全部 UI 再取证 |
| 本轮 `verify:api` | inventory=263；passed=262，failed=0，expected_negative=1，field_failed=0，state_checks=59/59 | 已将旧 runtime 占位断言改为有实际测试账号和控制器契约的状态验证；有些预期状态为409/404/503。**不能解释为263项生产业务全部成功运行** |
| 本轮最终构建及 source/fresh/frontend/backend/console/auth/navigation/production/container-services/system-license/runtime/smtp/oauth-transport | 实际执行通过，摘要见本轮证据 | source镜像证据未修改；新增SMTP/UI在注册override中；最后controller超时/init变更后重跑runtime/API/真实Docker及installer，其他完整测试在该变更前通过；这些检查不替代外部服务验收 |
| 基础设施批次 `verify:container-services` | 完整测试通过 | access JSONL、indexer、部署验证、Kafka 初始化、receiver、持久化、Kibana、Docker adapter、后台告警 scheduler |
| 本轮新增 `verify:runtime` | 收尾21项通过 | Native/Docker分流、认证、隔离、profile/header透传、断连取消；切换/归档/停用、活动租约409、controller失败不写库、批量部分失败保留结果、停用账号不调度、过期凭据不复用；10.5秒Engine响应延迟回归通过 |
| 本轮真实 Docker inference 整链 | `account-runtime-inference-live.test.mjs` 连续两次通过，已纳入 `verify:runtime:docker` | 真正controller→账号worker→uTLS→临时可信CA的HTTPS服务：JSON、增量SSE、count_tokens、usage/cache字段原样传递、429、请求头隔离、截断拒绝和端到端取消；抓包JA3/标准JA4命中下述结果。服务返回的是显式fixture数据，不是Claude模型推理或生产用量 |
| 本轮真实 Docker 管理整链 | `account-runtime-management-live.test.mjs` 通过；三份live测试最终顺序运行3/3通过 | 实际管理handler、临时JsonStore磁盘重开、真实Engine：启动/健康/日志、观察员拒绝、Native切换和归档删除worker、停用停止worker且不再调度、实际关闭controller后503且原数据不变；所有测试资源清理通过 |
| 本轮新增 `verify:tls` | 全部通过 | 真正 uTLS ClientHello wire capture、JA3/JA4、HTTPS/CA/CONNECT、SSE、204、断连截断拒绝、取消、敏感临时文件清理；真实 Claude 上游未测 |
| 本轮新增 `verify:smtp` | 后端、安全与表单测试通过；输出见本轮证据文件 | 本地真实隐式TLS/STARTTLS、证书拒绝、AUTH失败、强制TLS不可用时不发送凭据；邮件告警/OTP/重试、磁盘重开、密码空白不丢失、解密失败不覆盖、env/secret读取；生产邮箱仍需真实凭据 |
| 本轮通知回归 | Webhook投递测试通过；scheduler/HTTP 8/8通过 | 实际本地2xx/5xx/timeout、重试脱敏、后台规则投递、去重、恢复、读写故障和重启持久化；没有连接生产通知平台 |
| 本轮新增 `verify:oauth-transport` | HTTPS refresh contract 与本地 HTTPS fixture 通过 | 证实 curl TLS exchange 能端到端更新并加密持久化 token；真实账号本轮刷新被上游 403 拒绝，因此没有进行真实模型推理 |
| Kafka 初始化回归 | 17/17 通过 | `rpk` mock：创建/复查、幂等保留、失败传播、默认与非法 topic；真实本地 broker 另行验证 |
| Webhook receiver 回归 | 7/7 通过 | 真实本地 HTTP/文件；Content-Length/chunked 上限、收据过滤、旧记录响应过滤、存储故障与恢复 |
| 持久化验收程序回归 | 4/4 通过 | 标记准备/检查/清理、拒绝不匹配 marker、重复账号与 Redis TTL 检测、失败回滚 |
| npm 生产依赖审计 | 37 个依赖，已知漏洞总计 0 | 仅代表该次审计源和依赖版本结果，不是整体安全审计 |
| 文档/脚本静态检查 | shell 语法、Compose 配置、文档 Bash 块/链接通过 | 安装脚本 Linux 分支有 mock 测试；本轮真实 daemon/部署在 Colima，不等于云服务器自动安装已实测 |

关键真实部署输出摘要：

```text
PASS HTTP configuration write/read backed by PostgreSQL
PASS Redis real SET/GET with bounded temporary key
PASS Kafka rest_proxy publish (1 acknowledged offset)
PASS Kibana real status, reverse proxy and five-role access boundary
PASS container deployment verification (checked contracts and configured infrastructure only)
PASS real alert channel persistence, webhook delivery and receiver evidence
PASS unique real HTTP access event indexed once in Elasticsearch
PASS authenticated Kibana data view exists and matches the indexed access logs
PASS Docker Engine CPU/memory and sampled network rates (11 running containers)
PASS temporary alert channel/deliveries removed and test session revoked
```

## 5. 未实现或未验证的边界

### 收尾故障复现与修复记录

- `enabled:false` 原先仅停止worker，调度候选仍可能选择它；两条候选过滤现均排除显式停用账号，回归先失败后通过。
- 批量归档/切换中途失败原先隐瞒已完成项目；现在持久化每项结果及partial/failed状态，返回非2xx和run_id，成功项保留、失败项可单独重试；全成功DTO不变。
- Docker `stop/restart?t=10` 与原10秒Engine请求超时相撞；增加10.5秒延迟用例复现，修改为Engine 20秒、管理客户端30秒后通过。
- 极早restart→stop存在worker尚未注册SIGTERM监听器的PID1窗口，实测出现137；创建worker启用Docker init后连续四次stop为0/0/143/143，无137。143是正常SIGTERM终止，不是SIGKILL。
- 稳定监控验收与动态容器创建/删除同时运行时曾失败（容器已消失，统计不可用）；未伪造统计或放宽断言。隔离动态测试后，真实12容器CPU/内存/网络采样及清理通过。
- 早先curl本地截断测试曾偶发LibreSSL错误，后续完整回归通过；尚未确认该偶发问题的根因，不声称已专门修复。

以下事项必须保留在交付结论中，不能用页面打开、配置持久化或契约测试通过掩盖：

1. **账号级 Docker runtime 本轮已实现并通过局部实测。** 按账号独立 worker 的创建/健康/重启/日志/停止/删除在验证daemon通过；另两次真实Docker→uTLS→临时HTTPS整链验证通过（JSON/SSE/count_tokens/usage/cache透传、429、截断、取消和握手）。切换/归档删除worker、停用停止worker、活动租约409、controller失败不写库均有自动化测试。生命周期管理仅在controller已配置时启用，Native仍可独立运行。云端多实例并发、Docker/内核策略尚需实测；PTY/REPL不属于此HTTP推理worker能力，不支持。
2. **`proxy-error-events` 仍返回 `recorded:false`。** 该事件记录管线没有真实数据采集；空 rows/summary 不能视为“已经记录而没有错误”。需要接入实际代理失败事件与持久化后再验收。
3. **workers 数字仍是保存的配置值，未实现任意数量的 Gateway 进程编排。** 它不等于账号隔离的 Docker inference worker 数量，也不证明通用多进程管理。
4. **TLS 传输本轮已实现本地真实握手验证。** uTLS helper 捕获的 JA3 与给定值一致；标准 JA4 按 FoxIO 规范为 `t13d1713h1_5b57614c22b0_6a3d802a7139`。用户给的四段 JA4 是额外元数据格式，不应称标准 JA4 命中。云部署虽已默认 uTLS，尚未在云上抓包。
5. **Kibana 当前只采 Gateway HTTP access 日志。** 其他服务 stdout/stderr 保留在 Docker 日志中，没有统一采进 ES。外部 Kibana URL/session proxy 与日志采集目标是两条配置链，不能修改 URL 就宣称外部 ES 已接通。
6. **本轮 Claude 真实推理未验证。** 没有向新 PostgreSQL 部署导入本机真实 OAuth 凭据；该账号存储 Token 已过期，本轮 token refresh 返回真实上游 HTTP 403，因此没有请求推理模型，也不把生产真实调用标通过。用户明确要求不处理出口代理，故不在此报告其诊断/验证结论。
7. **SMTP / 生产通知。** 邮件渠道、OTP、加密持久化、重试以及真实本地隐式TLS/STARTTLS、证书拒绝、认证失败已验证；生产SMTP地址/凭据/发件域/收件人、生产Webhook地址及认证尚未提供，最终入箱和通知平台展示仍未通过生产验收。需在系统/告警中心保存实际配置、刷新读回、发送测试并由接收端核对，再用真实规则验证；本地成功不自动变成生产通过。
8. **云服务器及公网 HTTPS 未验证。** arm64 Colima 成功不能替代 x86_64 构建、云防火墙、DNS/ACME、磁盘及系统限制实测。应使用实际域名和云主机按空白验收表再跑。
9. **没有完成每个菜单的全部控件逐一手工验收。** 已完成十二菜单浏览器导航、关键 UI 自动化和指定基础设施链路；全量交互/异常组合仍应按 [验收清单](ACCEPTANCE.md) 补齐。

## 6. 后续部署复验

一键安装和卸载用法见 [部署文档](README.md)。服务器首次部署后，按相同 env/Compose 项目执行基础验证、真实观测测试和持久化测试；文档中 `dc` 会选择可用的 Compose 命令：

```bash
# 在项目根目录的 Bash 会话中，先按 README 第 10 节定义 dc。
dc exec -T gateway node /app/docker-entrypoint.mjs node /app/docker-verify-deployment.mjs
# Webhook/ES/Kibana/Docker 验收的准备、命令和清理说明：
# docker/tests/README.md
# 默认卸载/重装标记验证：
# docker/tests/persistence.md
```

之后使用实际通知地址、邮件服务和有效 Claude 账号完成真实业务请求；出口代理保持部署者现有配置，本轮不处理。每项保留请求/事件标识和相应接收/存储证据，不输出 token 或密码。缺条件时明确记为阻塞，不将本地 fixture 结果转换为生产通过。

## 7. 10 月 27 日指标、Kafka 加密与授权配置最终复验

本节为本次修复后的补充证据，不将前文历史验收自动升级为全量功能通过。最终 Gateway 镜像为 `sha256:014587fdaa4c92bf690b1abc303545486265343a08f587768f281ee4731d2841`，已通过原安装入口更新到 `claude-gateway-e2e`，容器健康状态为 `healthy`。验证环境是本机 Colima 的 Linux Docker，尚未在实际云服务器部署测试。

### 指标修复

- `1h` 按一小时筛选，`24h`、`7d` 及有效日期边界保留；非法日期返回 400，不把无效日志时间加入统计。
- 总请求、成功、网关拦截、上游错误均来自持久化请求记录。账号请求量按实际账号名称、邮箱或原始 ID 显示；不存在的账号不会借用其他账号名称。
- 延迟仅采纳成功请求的有效耗时，在响应处理完成时冻结，排除后续租约释放、账号更新和计费写库耗时。
- 首 token 时间从完整 SSE 内容事件测量，可跨网络分片；心跳和 metadata 不作为首 token，旧记录缺失该字段时仍显示无样本。
- HTTP 200 SSE 内的错误按语义状态记录，覆盖内容输出前后错误及中途断流。客户端响应保留；失败请求不进入成功延迟/TTFT 样本，也不按成功请求计费。
- 读库故障返回 503，页面显示可重试错误并清除旧统计；不再将读取失败显示成零数据。刷新、时间窗口切换和过期响应隔离已验证。

| 检查 | 实际结果 | 证据 |
| --- | --- | --- |
| `npm run verify:metrics` | 8/8 通过：6 个前端组件测试及 2 个 HTTP/存储测试 | [metrics-focused.txt](evidence/metrics-focused.txt) |
| 最终镜像内 HTTP→Gateway→本地上游→PostgreSQL | 2/2 通过；独立临时表，覆盖非流式、分片 SSE、错误、耗时、1h/24h、重启持久化和读库失败 | [metrics-postgres-http.txt](evidence/metrics-postgres-http.txt) |
| Backend 回归 | `verify:backend` 完整命令通过 | [config-backend-regression.txt](evidence/config-backend-regression.txt) |
| 控制台回归 | `verify:console` 完整命令通过；141 条 HTTP 断言、56 种 route/method 请求 | [console-config-regression.txt](evidence/console-config-regression.txt) |
| 构建及来源检查 | `build`、`verify:source`、`verify:fresh` 通过；原站 mirror 未修改 | [metrics-build-source.txt](evidence/metrics-build-source.txt) |
| Docker 页面手工检查 | 实际切换 1h/24h/7d 并刷新，窗口及结束时间随操作更新，空态正常 | [metrics-page.png](evidence/metrics-page.png) |

PostgreSQL HTTP 测试真实运行 8 个主流程请求，其中 3 次成功、1 次网关拦截、4 次上游错误，核对延迟样本为 3、首 token 样本为 1；其余语义错误与慢速计费场景也在同一隔离测试中执行。该上游是明确的本地测试服务，不是真实 Claude。测试独占 `metrics_test_<uuid>` 表，最终临时表数量为 0。

最终只读检查现有 `backend_state` 为：`logs=0`、`oauthAccounts=0`。页面因此显示总请求 0、延迟和首 token “样本不足”，与实际数据一致。没有导入本机真实 OAuth 凭据，没有写入演示请求，也没有改动现有账号密码和配置。真实业务流量产生后才会有相应统计；不能补造历史 TTFT。

### Kafka 加密与授权配置复验

- 安装程序保留现有 env、secret 和数据卷；五角色登录、HTTP 配置写入/读取、Redis SET/GET、Kafka 实际 ACK、Kibana 及组件健康检查通过，详见 [config-metrics-deployment.txt](evidence/config-metrics-deployment.txt)。十二菜单的读取契约通过不代表所有外部业务已经通过。
- 最终镜像独立 Docker 回归 1/1 通过：挂载加密密钥后 Kafka 凭据加密保存与 PostgreSQL 读回、授权配置加密保存、签名测试服务激活/续期、应用容器重建、PostgreSQL 重启及保留密钥后的恢复均验证。缺少密钥会报告故障并保留原密文。测试只创建和清理自有容器、网络及测试卷，详见 [license-config-docker.txt](evidence/license-config-docker.txt)。
- `verify:system-license`、`verify:kafka-encryption` 回归通过，详见 [system-license-regression.txt](evidence/system-license-regression.txt) 和 [kafka-final-regression.txt](evidence/kafka-final-regression.txt)。签名 fixture 成功不代表已获得真实厂商授权。

本轮仍未验证真实 Claude 推理及生产 SMTP/通知服务，也未在云服务器执行；这些边界不会因本地 Docker 测试通过而改变。复验命令和隔离规则见 [测试说明](tests/README.md)。
