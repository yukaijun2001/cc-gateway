# Claude Gateway 容器部署

套餐不再自动初始化，空库的套餐列表为空，由超管按需手动创建。旧版自动生成、未修改且没有任何订阅或订单引用的“管理员套餐”会在启动时清理，之后不会重建；手动创建或修改的套餐、订阅与订单保留。

本目录把现有源码构建为容器，并提供 PostgreSQL、Redis、Kafka 兼容服务、Elasticsearch、Kibana 和监控适配器。`docker_install.sh`、`docker_uninstall.sh` 位于项目根目录，实际脚本实现集中在 `docker/scripts/`。默认启用基于账号 TLS profile 的 uTLS HTTP/1.1 上游传输，并由专用控制器按需创建每账号隔离 worker；要回退普通 curl 可显式设置 `CLAUDE_UPSTREAM_TRANSPORT=curl`，但 curl 不应用自定义 ClientHello profile。

### Gateway 内存配置

Gateway 默认容器内存上限为 10 GiB，Node.js 老生代堆上限为 8192 MiB，剩余内存供请求 Buffer、TLS、数据库驱动和启动进程使用。在 `docker/.env` 设置 `GATEWAY_MEMORY_LIMIT=10g` 与 `GATEWAY_NODE_HEAP_MB=8192` 后重新创建 Gateway 即可应用；仅 `docker restart` 不会更新容器配置。增加堆上限时应同步增加容器上限并预留堆外内存。这两个设置仅作用于 Gateway，不会扩大各账号 Worker 或中间件的内存限制。

PostgreSQL 事务使用查询返回的新对象作为原始快照，仅为事务工作副本完整复制一次；提交时不会再为校验复制整份日志和用量历史。写锁、数据库事务、回滚与返回值隔离保持不变。

### 客户端工具兼容

内置 23 工具是 Claude Code 2.1.290 的捕获模板样本，不是客户端工具数量上限。Gateway 转发本次请求实际携带的 MCP/本机工具、Schema 和延迟加载标记；不再用模板覆盖客户端注册表，也不注入客户端未注册的 `ToolSearch`。模板、TLS 配置和数据库绑定保留，用户的工具定义不写入共享模板。工具别名与 `tool_choice`、历史调用和 JSON/SSE 响应同步还原。需要重建 Gateway 镜像后生效，详见 [定位与验收记录](../docs/client-tool-registry-2026-11-10.md)。

### 推理请求超时

超管在「策略模板 → 账号池参数 → 会话策略」设置 **推理请求总时限（秒）**（`policy.request_timeout_seconds`）。默认 `0` 表示不限制总时长；例如 `1200` 表示 20 分钟。该值覆盖环境变量的总时限，并随账号策略传给 Gateway、runtime controller 和按需创建的账号 Worker。修改后不需要重启 Worker；已开始的请求保留开始时的配置，重试共享同一总预算。

模板仍沿用「创建账号时复制」规则：修改模板不自动覆盖旧账号。旧账号可在账号详情的策略编辑，或由超管使用账号池批量修改，设置同名字段。旧模板和缺少该字段的策略默认显示 `0`。

独立的连接、响应头和无数据等待限制仍从 `docker/.env` 读取：

| 配置 | 默认值 | 含义 |
| --- | --- | --- |
| `CLAUDE_UPSTREAM_CONNECT_TIMEOUT_MS` | `30000` | cURL/uTLS 建立连接、代理隧道及 TLS 握手的等待上限 |
| `CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS` | `600000` | 每次上游尝试收到响应头前最多等待 10 分钟，包含连接阶段 |
| `CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS` | `600000` | 等待下一段响应数据最多 10 分钟，收到数据后重新计时 |
| `CLAUDE_UPSTREAM_TIMEOUT_MS` | `0` | 缺少账号策略字段时的兼容回退；`0` 不设置总截止时间，正数包含重试及重试等待 |

环境变量单位为毫秒。连接/响应头/无数据等待有效范围为 `1`～`900000`；总时限有效范围为 `0`～`2147483000`，策略输入为 `0`～`2147483` 的整数秒。安装/升级将缺失、空值和旧版总时限默认值 `120000`、`600000` 迁移到 `0`；响应头和无数据等待中的缺失、空值或旧默认 `120000` 仍迁移到 `600000`，其他自定义值保留。连接等待仍为 30 秒。Compose 固定读取持久化 `.env`，避免 shell 中遗留的旧值覆盖。Node `fetch` 模式还受其内置连接/响应等待限制约束。

设置 `0` 后，推理流持续返回内容或心跳时可以超过 10 分钟，直到上游正常结束；这不取消连接、响应头和无数据超时。正在等待客户端接收数据时，不计为上游无数据。推理路由关闭 Express 的额外 socket 超时；Nginx 的 `/v1/` 与 `/api/v1/` 均采用一天的**空闲**读写保护，不设置请求总时长。普通管理 API 保持原有超时。若前置 New API、宝塔反代或调用客户端设置了更短超时，也需要同步调整。

活跃请求每 30 秒续期账号并发租约，避免长流被误当成空闲容量；正常完成、客户端取消或失败后停止续期并释放租约。进程退出而未释放的租约仍会过期回收。

连接、响应头、流中无数据和总时限分别记录为 `upstream_connect_timeout`、`upstream_header_timeout`、`upstream_idle_timeout`、`upstream_total_timeout`（504）。调用方断开记为 `client_cancelled`（499）、来源 `client`，不新增账号故障、不计入拦截或上游错误统计，仍保留在请求日志。旧版本误归类的记录在读取时兼容纠正，不改写数据库原始记录。新记录带 `client_disconnect_event`、`cancellation_phase` 和 `upstream_http_status`，可区分连接事件和断开阶段。没有可确认超时原因的上游中断记为 `upstream_aborted`（502）。流已开始时，仍连接的客户端会收到 SSE `error` 事件；HTTP 状态已发送为 200，此时以事件和请求日志中的错误状态为准。失败或取消的部分流不作为成功推理结算。

`./docker_deploy.sh` 会重新创建本项目的按需 Worker，保留命名数据卷、环境文件及密钥。仅重启旧 Worker 不会更新其镜像或环境配置。

这是一套单机 Compose 部署，不是数据库高可用集群。本文说明代码已实现的部署方式；**并不代表某台服务器已经通过全部业务验收**。每次实际部署按 [验收清单](ACCEPTANCE.md) 记录结果，外部代理、Webhook 和 Claude 上游调用另行验证。

普通 curl 与自定义 TLS profile 的区别、uTLS 启用方式及本地抓包验证边界，见 [TLS 传输](TLS-TRANSPORT.md)。

## 1. 服务器准备与一键部署

建议完整部署的 Linux 云服务器至少 4 vCPU、24 GiB 内存、40–60 GiB 可用磁盘；日志量较大时需更多空间。默认服务内存限额合计约 16.6 GiB（包含一次性 Redpanda 初始化容器），镜像构建、操作系统、Docker 和按需账号 Worker 还需要额外余量。内存限额是上限，不是启动时预先分配的内存。日志、业务数据和镜像会继续占用磁盘。

主 Gateway 容器默认内存上限为 `10g`，Node.js old-space 上限为 `8192` MiB，其余空间留给 Buffer、原生模块、网络连接及 uTLS 子进程。旧部署的 `docker/.env` 没有下列变量时，也会使用新的默认值；显式配置过这两个变量的部署须同步更新原值。可在该文件中设置：

```dotenv
GATEWAY_MEMORY_LIMIT=10g
GATEWAY_NODE_HEAP_MB=8192
```

修改后使用 `./docker_deploy.sh --branch baota --app-only`，或只重新创建主 Gateway：

```bash
docker compose --env-file docker/.env -f docker/compose.yml up -d --no-deps gateway
docker inspect --format '{{.HostConfig.Memory}}' "$(docker compose --env-file docker/.env -f docker/compose.yml ps -q gateway)"
```

默认 `10g` 的验证值为 `10737418240` 字节。单纯执行 `docker restart` 不会应用新的内存配置。此调整不修改数据卷，也不扩大 PostgreSQL、Redis、Elasticsearch 等其他服务的现有限额。

Git 仓库根目录就是 `cc-gateway-project/`。部署时复制或克隆完整仓库到服务器，不能只上传 `docker/`：镜像构建依赖 `src/`。运行适配器位于 `docker/services/`，一起构建进应用镜像，不依赖宿主机源码绑定。业务数据及 secrets 不会被复制进镜像。

默认使用自动探测到的公网 IPv4 进行 HTTP 部署：

```bash
cd /www/wwwroot/cc-gateway
./docker_install.sh
```

本项目控制台入口仅使用 HTTP，nginx 容器监听 80，Compose 不发布宿主机 443，也不会申请或配置证书。授权签发服务现在与主项目使用同一份 Compose 编排：安装器先启动内部 `issuer-postgres`/`issuer`，再启动 Gateway，自动为该 Gateway 的持久 instance ID provision 专属 API Key、创建一次性激活码并完成在线激活。首次部署时，脚本通过 `api.ipify.org` 与 `checkip.amazonaws.com` 两个公网地址查询服务自动探测 IPv4；两者均成功时要求地址一致，单个服务不可用时使用另一个结果。探测失败、返回私网地址或结果不一致会在创建/修改 `.env` 和 secrets 前停止。默认优先发布宿主机 TCP `18080`，授权服务优先发布 `8787`；若已被宿主机进程或其他 Docker 项目占用，会分别顺延选择后续可用端口并同步更新公网 issuer 身份。安装结束时会输出实际控制台 URL 和授权服务 URL，请在云安全组和服务器防火墙开放这两个端口。

地址探测需要宿主机的 `curl` 和 Python 3；脚本仅在缺失时补齐，Linux 使用 apt/dnf，macOS 使用 Homebrew。安装失败会停止且不创建部署配置或密钥。公网查询反映服务器出口 IP，云平台仍须将该公网 IP 的实际 HTTP 入站端口映射到本机；经 NAT、负载均衡或独立出口网关部署时，可用下面的显式地址覆盖。自动端口检测不会停止任何其他服务。完整部署的授权步骤使用 `ISSUER_BOOTSTRAP_ADMIN_ID` / `ISSUER_BOOTSTRAP_ADMIN_PASSWORD`；若管理员已改密，提供当前凭据或按终端提示输入。启用 Authenticator 时，容器就绪后提示输入当前验证码。日常定向更新见下文 `--app-only`，不会执行部署登录。密码和验证码不会写入日志或镜像。

若服务器禁止访问公网地址查询服务，可手动指定：

```bash
./docker_install.sh --public-url http://公网IP:18080
```

`--public-url` 仅接受 `http://` 地址。已有 `.env` 的业务配置、secrets 和数据卷会保留；每次部署会校验 HTTP 端口，如果不可用则自动更新 `HTTP_PORT` 与 URL，并在改写前保留权限为 `0600` 的配置备份。旧配置中的 Caddy HTTPS 入口项会移除，控制台 Cookie 会设置为非 Secure 以匹配纯 HTTP。统一编排中的授权签发器使用独立端口和数据库卷；签名私钥只挂载给 issuer，Gateway 只获得验证公钥和实例 API Key。

使用独立配置文件（可选）：

```bash
./docker_install.sh --env-file /etc/claude-gateway/production.env
```

脚本行为：

1. 不存在配置时复制 `docker/.env.example`；默认首次部署自动探测公网 IPv4 并优先使用 HTTP 18080，授权签发服务使用另一个内部数据库、签名密钥和默认 8787 端口。显式 `--public-url` 仅初始化新配置。已有配置保留业务设置；仅 HTTP 入口配置在升级时会按需对齐，部署时更新 `APP_DEPLOYED_AT` 元数据。
2. 只生成缺失的 PostgreSQL 密码、Redis 密码、OAuth 加密密钥和 JWT 签名密钥；不重置已有内容、账号密码或数据卷。
3. 缺少运行环境时，Ubuntu/Debian 使用 Docker 官方 apt 仓库，RHEL/CentOS/Rocky/Alma/Fedora 使用官方 dnf 仓库；macOS 优先 Homebrew 补齐 Docker、Compose、Buildx 和 Colima。macOS 需先具备 Homebrew。Linux 安装所需 root/sudo 权限由系统处理。
4. 已可访问的 Docker daemon 不重启；缺少 daemon 才尝试启动 Docker 服务或 Colima。Colima 初次启动默认 4 CPU、8 GiB 内存、60 GiB 磁盘，可设置 `COLIMA_CPU`、`COLIMA_MEMORY`、`COLIMA_DISK`。
5. 构建 Gateway、nginx 前端与授权签发镜像，先执行 issuer `up --wait`，再执行完整 Compose `up --wait`。Gateway 健康后，安装器自动读取 instance ID、调用内部 issuer 创建绑定凭证和一次性激活码、重建 Gateway 并验证 `access.allowed=true`。默认最多等待 900 秒；可通过 `DEPLOY_WAIT_TIMEOUT=1200` 调整。
6. 检查 Gateway 数据库/缓存 readiness、TLS profile，再执行真实部署验收程序。验收失败返回非零退出码并保留容器、卷和密钥供诊断。

替换源码后，完整部署使用当前管理员凭据；仅在明确跳过 Kafka/Kibana 等功能验收时使用：

```bash
./docker_install.sh --env-file /etc/claude-gateway/production.env --skip-verify
```

`--skip-verify` 保留容器健康、Gateway readiness、自动上号 Worker 运行状态和 TLS profile 检查，但跳过完整功能验收。它仍会执行授权初始化所需的管理员认证，不能用来免除该步骤的 2FA；仅更新已有站点应用时使用 `--app-only`。Worker 必须按 `ONBOARDING_WORKER_ENABLED` 配置报告一致状态；默认启用时要求实际 running。被跳过的项目不得标记通过。

## 2. 结构、入口及内部服务

```text
cc-gateway-project/             # Git 仓库根目录
├── docker_install.sh          # 稳定部署入口
├── docker_uninstall.sh        # 稳定卸载入口
├── src/                      # 原应用源码、生产依赖和构建输入
├── server/                   # Express/TypeScript API 与领域源码
│   └── Dockerfile            # 唯一的生产 API Dockerfile（根目录为上下文）
├── .env.example              # 本地源码开发占位示例；不是 Docker 配置
└── docker/
    ├── compose.yml
    ├── web.Dockerfile
    ├── .env.example
    ├── .env                  # 首次部署生成，不提交
    ├── secrets/              # 首次部署生成，不进入镜像
    ├── scripts/              # 安装、卸载、环境引导及共享逻辑
    ├── services/             # Docker 指标代理、日志索引器
    ├── entrypoint.mjs
    ├── verify-deployment.mjs
    └── ACCEPTANCE.md
```

| 服务 | Compose 内部地址 | 用途 | 默认暴露到宿主机 |
| --- | --- | --- | --- |
| nginx 1.27.5 | `web:80` | 静态前端、HTTP 入口、API/SSE 反向代理 | 优先 18080；冲突时自动选择可用端口 |
| Gateway | `gateway:3000` / `api:3000` | Express 管理 API、Claude 数据面 | 否 |
| License Issuer | `issuer:8787` | 当前 Compose 的在线签发、激活和撤销状态 | 优先 8787；冲突时自动选择可用端口 |
| Issuer PostgreSQL | `issuer-postgres:5432` | 授权凭证、激活码和许可证状态 | 否 |
| PostgreSQL | `postgres:5432` | 业务状态的权威存储 | 否 |
| Redis | `redis:6379` | 缓存与真实健康检查 | 否 |
| Redpanda | `redpanda:9092` / `redpanda:8082` | Kafka 协议 / REST Proxy | 否 |
| Redpanda 初始化 | 无监听端口 | 幂等创建本地 Kafka topic，成功后退出 | 否 |
| Elasticsearch | `elasticsearch:9200` | HTTP 访问日志索引 | 否 |
| Kibana | `kibana:5601/admin/kibana` | 管理员系统日志视图 | 否 |
| TLS Sidecar | `tls-sidecar:39090` | 从 PostgreSQL 读取已保存 TLS profile | 否 |
| Docker 指标代理 | `docker-metrics-proxy:2375` | 只允许容器清单及统计 GET 请求 | 否 |
| 日志索引器 | `log-indexer:18100/healthz` | 实际访问 JSONL → Elasticsearch | 否 |
| 账号 runtime controller | `account-runtime-controller:2376` | 校验的账号级 worker 生命周期/推理代理；与 Docker metrics proxy 分别挂载 Docker socket | 否 |

容器互访使用这些服务名，`127.0.0.1` 指向当前容器自身。nginx 和统一部署的 License Issuer 使用 HTTP 宿主机端口；不要开放 PostgreSQL、Redis、Kafka、Elasticsearch、Kibana 或 Docker API 端口。Issuer 同时加入私有 `issuer-backend` 网络（供 Gateway 调用）和非 internal 的 `issuer-public` 网络（让 Docker 的宿主机端口发布真正可达）。

## 3. Production administrator and console authentication

A fresh database initializes `sys_wutong` with a per-installation password from `docker/secrets/bootstrap_admin_password`. The installer generates this secret once, or uses an explicitly supplied `BOOTSTRAP_ADMIN_PASSWORD` / `ISSUER_BOOTSTRAP_ADMIN_PASSWORD`. There is no shared initial password in source. Existing database passwords are never reset by an upgrade. The other five roles remain created by their permitted parent administrator; production disables development fixtures.

Control-panel passwords use bcrypt; control-panel sessions use HS256 JWT. The persistent `docker/secrets/jwt_secret` is injected into `JWT_SECRET`; missing keys prevent production startup. `CORS_ORIGINS` is an explicit browser-origin whitelist (blank defaults to `PUBLIC_BASE_URL`). Claude `/v1/*` requests still use `sk-` API keys, not console JWTs.

生产默认 `PUBLIC_REGISTRATION_ENABLED=false`，关闭陌生用户自助注册，保留已有用户登录。需要公开注册时显式设为 `true`，并在控制台开启对应的密码注册或邮箱验证码方式。后端执行与页面一致的登录方式限制。超管登录恢复入口保留，普通用户不能通过该入口绕过登录方式配置。

非管理员新建的 Key 仍为待审核状态，只能由超管批准。用户只能重新启用自己主动禁用的已审核 Key；管理员禁用、拒绝或挂起的 Key 必须重新由管理员处理。每次模型调用同时检查 Key 与所属用户状态。封禁会撤销已有会话、挂起 Key；解封不会复活旧会话或自动恢复 Key。超管用户列表中已封禁、非超管用户的“删除”按钮会二次确认并清理其数据库数据。

Docker 构建固定使用 BLA 3.1.2 保护 `console-auth` 和 `console-sessions`，完成源码结构验证、打包检查、ESM 适配、运行验证与双模块篡改拒绝验证后才生成镜像。工具依赖只存在于独立 Node 24 构建阶段，应用运行时仍为 Node 22.22.3。失败中止构建，不降级到未验证产物。运行镜像不含后端源码、声明文件和源码映射；前端保持单 JS/CSS，不加入额外混淆体积。镜像内 `/app/server/dist/auth-protection.json` 记录该次构建的范围和哈希。BLA 增加分析与篡改成本，接口权限由服务端与数据库检查保证。

已有部署的日常源码升级（数据库、Issuer 等中间件配置不变），使用定向更新：

```bash
cd /www/wwwroot/cc-gateway
git pull --ff-only origin baota
./docker_deploy.sh --branch baota --app-only
```

`--app-only` 等价于只执行 `build gateway web` 和 `up -d --no-deps --force-recreate --wait gateway web`，随后检查 Gateway readiness。它保留中间件、已有授权、数据库卷、`.env` 和密钥；不调用管理员登录、2FA 或授权初始化，也不把 readiness 当作完整业务验收。网页登录仍正常要求已启用的 2FA。替换 Gateway/Web 容器时会短暂中断服务。

首次安装、需要创建新 secret 或变更中间件时，使用完整的 `./docker_install.sh` / `./docker_deploy.sh`。完整部署在容器就绪后登录管理员读取实例 ID；当前密码与初始化 secret 不同会明确提示，交互终端可重新输入当前账号密码。启用了 Authenticator 时，此时才提示输入手机上的当前 6 位码，完成后用同一个已验证会话执行授权和验收，最后注销。验证码、密码和会话不写入 `.env` 或日志，升级不会重置现有数据库密码。

无人值守的完整部署需通过 `ISSUER_BOOTSTRAP_ADMIN_ID` / `ISSUER_BOOTSTRAP_ADMIN_PASSWORD` 和必要时的 `ISSUER_BOOTSTRAP_ADMIN_TOTP` 提供当前认证资料；验证码过期会明确报出 2FA 错误。首次绑定必须在网页登录页扫描二维码并完成一次绑定。已有站点的日常自动升级可使用 `--app-only`。不要执行 `--purge`。


## 4. PostgreSQL、Redis 和数据保留

`STORAGE_BACKEND=postgres` executes numbered SQL migrations from `server/src/db/migrations/` during initialization. Business entities use separate relational tables: users, groups, api_keys, oauth_accounts, oauth_credentials, model_pricing, usage_records, request_logs and settings. A failed migration prevents readiness; it is never reported as a successful empty database.

Redis 启用密码认证和 AOF 持久化，使用 `redis-data` 卷；它不是业务状态的权威存储。当前实际用途包括账号池/账号详情/用量统计的共享聚合报表、运行时指标快照（1 秒 TTL）和跨 Gateway 实例的认证限流计数。readiness 会对 Redis 发起真实 PING。数据库/缓存不可用时不会返回健康的 readiness。

账号报表使用既有 Redis 连接自动启用，无需新增环境变量或数据库迁移。默认运行后台快照：启动即预热，每2秒检查历史版本、每5秒更新滚动窗口；打开账号池/详情时先读取已完成的数字快照，不在用户请求中重新聚合历史。新账单提交后，旧统计可短暂先展示并标记“统计更新中”，后台更新后通过 `/api/admin/oauth-accounts/events` SSE 通知页面静默读取新数据。统计时间会展示在页面上。实时状态、归属和权限仍逐次读取，不从数字快照继承。

展示快照与严格短缓存使用不同键：`claude-console:account-snapshot:v1:` 保存最多5分钟、同统计日的最后成功快照，`claude-console:account-report:v2:` 保留原有按历史revision失效的1秒精确缓存。冷启动尚无快照、快照跨日/超过5分钟或历史数据不能安全投影时，回到原精确查询路径。缓存键隔离数据库实例、schema、账号/用户范围、时间窗口和时区，只保存数字统计，不存凭据、账号资料、权限结果或完整请求内容。

报表新鲜度为采集时刻起 1 秒，Redis 命中不重新续期；计算本身已超过有效期的结果不会写入共享缓存。单份报表超过 2MiB 时也不写入。Redis 报表读/写各最多等待 100ms，故障后退避 5 秒并回到 PostgreSQL。该回退仅限统计报表，不改变认证限流在 Redis 故障时返回503的现有规则，也不让 readiness 把故障报告为健康。

SSE沿用已登录会话，凭据放请求头/同源Cookie，不放URL；只发送版本与采集时间，不发送任何账号数据。默认15秒心跳并重新验证会话/权限/授权状态；页面隐藏时断开、恢复时重连，最后一个页面订阅卸载后释放连接。Nginx现有管理API代理已关闭缓冲，保留SSE心跳即可，不需要开放新端口或更换中间件。

| 卷 | 内容 |
| --- | --- |
| `postgres-data` | PostgreSQL 数据 |
| `redis-data` | Redis AOF 等持久文件 |
| `redpanda-data` | Kafka 主题与消息 |
| `elasticsearch-data` | HTTP 日志索引、Kibana 保存对象 |
| `gateway-data` | Gateway 的访问日志文件等运行文件；**不是当前业务 JSON 主库** |
| `log-indexer-state` | 日志消费 checkpoint |

卷名默认带 `claude-gateway_` 前缀；实际由 `COMPOSE_PROJECT_NAME` 决定。更换这个名字会使用另一组卷，表现为一个新实例，不能当作数据丢失后直接重新初始化。

**旧 JSON 不会自动导入。** 本地 `src/.data/state.json`、历史日志及真实 Claude 账号不进入镜像。首次 PostgreSQL 部署是新数据库，加上默认目录、模板与一个平台超管；不会自动复制本机已有业务数据。若要迁移旧状态，先离线备份 JSON 和原 OAuth 加密密钥，做单独的状态迁移及核验；不要直接覆盖已运行的 PostgreSQL 业务表。

OAuth、Webhook 和部分集成凭据依赖 `oauth_token_encryption_key` 解密。仅备份数据库而丢失这个密钥，无法恢复这些加密内容。密钥轮换必须配合数据重新加密，不能直接替换文件。

默认一键部署会把主项目和 License Issuer 一起安装在同一个 Compose 项目中，但使用独立的
签发数据库卷、私钥 secret 和容器。安装器先启动 Issuer，再启动 Gateway；Gateway 健康后，
自动读取持久 `instanceId`、创建绑定到该实例的 API 凭证及一次性激活码，随后通过在线接口
激活，并检查 `access.allowed=true`。验证公钥、实例 API 凭证及 issuer 地址由安装器写入本机
配置/secret；Gateway 通过 `_FILE` 读取 API 凭证，签名私钥只挂载给 Issuer。已存在且有效的
授权及凭证在重复部署时保留。首次自动激活使用 `.env` 中的 `ISSUER_BOOTSTRAP_ADMIN_ID` 和
`ISSUER_BOOTSTRAP_ADMIN_PASSWORD` 登录 Gateway；如果平台管理员已改密，部署自动激活需要
使用当前账号密码完成初始化，不能假定默认值仍可用。

此一体化模式适合单服务器开箱部署，不是独立于客户控制的商业授权签发平台：部署主机的
管理员控制 Issuer 私钥、数据库和应用容器，因此可自行控制这台服务器上的签发服务。若需由
发行方集中管理多个客户的授权，应单独托管 Issuer，并按 [授权签发服务说明](license-issuer/README.md)
进行人工 provision；该独立签发模式不由根目录的一键安装器自动配置。运行信息、授权协议和
能力边界见 [系统与授权配置](SYSTEM-LICENSE.md)。

## 5. Secrets 和公开访问设置

默认 secrets 位于 `docker/secrets`；自定义 `SECRETS_DIR` 可放在所选 env 文件中，或通过导出环境变量覆盖。相对路径以 `docker/` 为基准；生产建议使用绝对专用目录。配置文件不会被 `source` 执行，路径/地址设置不能包含命令或变量展开。

安装脚本将 secrets 专用目录设为 `0700`，单个文件设为 `0444`。原因是 Compose 的文件型 secret 实际绑定宿主文件，而 Gateway 使用 uid 1000；目录阻止其他宿主普通用户遍历，文件在容器中保持可读。Docker 管理员仍可读取 secrets。不要把 secrets 目录权限改成公开可遍历，也不要提交或打包这些文件进镜像。

编辑可选 secret 时，先赋予所有者写权限、使用受控编辑器填写、不将值放入 shell 命令历史，然后恢复权限，例如：

```bash
chmod u+w docker/secrets/kafka_sasl_username docker/secrets/kafka_sasl_password
${EDITOR:-vi} docker/secrets/kafka_sasl_username docker/secrets/kafka_sasl_password
chmod 444 docker/secrets/kafka_sasl_username docker/secrets/kafka_sasl_password
```

之后重建应用容器或重跑部署脚本，使进程重新读取 secret。PostgreSQL 数据卷已经初始化后，修改 `postgres_password` 文件本身不会由官方镜像自动执行数据库 `ALTER ROLE`。安装脚本会在启动 Gateway 前对数据库容器网络地址做真实密码查询；若确认是现有部署的密码不匹配，会通过本地 PostgreSQL 管理连接把**现有角色**同步到挂载 secret，并再次用 TCP 查询验证，绝不删除/重建卷。若角色、数据库不存在，或错误不是密码不匹配，脚本会停止并保留配置与数据，需由数据库管理员按轮换流程修复。Redis 和其他服务同样应协调重启及客户端凭据，不能只改一侧。

当前安全边界：

- 控制台仅提供 HTTP 入口，不发布宿主机 443。升级时会备份并清除旧 `CADDY_SITE_ADDRESS` / `HTTPS_PORT` 项，并将 `COOKIE_SECURE=false`；`PUBLIC_BASE_URL` 和 `HTTP_PORT` 会保持一致。上游 Claude HTTPS/TLS 传输和 TLS profile 属于出站鏈路，不会被这个入口设置改动。
- Gateway 的 3000 端口不发布到宿主机，`TRUST_PROXY=true` 只在经 nginx 的部署边界使用。
- Gateway 与 TLS sidecar 以非 root 用户运行，移除 Linux capabilities 并设置 `no-new-privileges`。不要给 Gateway 挂载 Docker socket。
- 公开认证接口使用 Redis 原子计数，按实际来源 IP 和规范化身份双重限流；登录/管理登录共享身份桶，注册别名共享注册桶。Redis 故障或单次计数超过 1.5 秒时认证返回 503，不降级放行；已登录控制台读取和模型推理不走该认证计数桶。
- 用户创建与修改使用字段允许列表。密码只存 bcrypt 哈希，禁止通过通用 PATCH 写入 `role`、`password_hash`、`login_kinds` 或复用提交的用户 ID。角色、密码、封禁由专用接口处理，并在事务内复核当前管理员身份。
- Cookie 写操作必须带可信 Origin；Bearer 调用不要求浏览器 Origin。控制台会话绑定当前密码及身份权限，修改角色、密码或关键身份字段会要求重新登录。
- **本次会话格式升级会让旧控制台登录失效一次**。保留现有用户、密码、角色和推理 `sk-` Key；重新登录即可，不需要清空数据库或卷。
- Elasticsearch/Kibana 内部安全认证关闭，仅位于 Compose 网络；Kibana 通过 Gateway 的管理员认证反代访问。需要外部/多租户 ES 时应单独启用 TLS 与服务认证。
- Redpanda 内部 broker 默认无 TLS/SASL，只允许 Compose 网络访问；连接外部 broker 必须配置对应认证。
- Docker socket 只挂到专用指标代理和账号 runtime controller，Gateway 与账号 worker 不挂载。指标代理按方法、路径和已列出的容器 ID 做只读允许列表；runtime controller 经过内部认证，限制可创建的镜像、网络、资源和本项目 worker 命名空间。`:ro` mount **不等于** Docker API 自带只读权限；这两个服务都属于高权限可信组件，不能对外发布。
- 当前是单节点且部分依赖必须健康后 Gateway 才启动；Kafka/Kibana 等服务启动失败会阻塞整栈部署，需要查看真实错误。

## 6. 日志推送：内置或外部 Kafka

默认使用内置 Redpanda REST Proxy：

```dotenv
KAFKA_ENABLED=true
KAFKA_BROKERS=redpanda:9092
KAFKA_REST_URL=http://redpanda:8082
KAFKA_TOPIC=claude-console.events
KAFKA_TLS_ENABLED=false
KAFKA_SASL_ENABLED=false
KAFKA_REST_AUTH_MODE=none
KAFKA_ALLOW_INSECURE_REST=true
```

`KAFKA_TLS_ENABLED=false` 对应内部未启用 TLS 的 broker；`KAFKA_ALLOW_INSECURE_REST=true` 只用于内部 HTTP。若要改用内置原生 Kafka，将 `KAFKA_REST_URL=` 留空；其余 broker/TLS 设置保持对应关系。

本地 REST Proxy 不会自动创建不存在的 topic。Compose 中的 `redpanda-init` 在 broker 健康后运行 `docker/scripts/redpanda-init.sh`：检查 `KAFKA_TOPIC`，缺失时创建 1 partition / 1 replica 的 topic，并再次读取确认。已有 topic 及消息保留，不删除、不重置。它是一次性任务，`Exited (0)` 为正常完成；Gateway 等待它成功退出才启动。初始化暂占最多 128 MiB 内存。

Topic 名称需为 1–249 个 ASCII 字母、数字、点、下划线或短横线，不能是 `.`、`..` 或以短横线开头；未设置或空值使用默认名称。页面中修改 topic 不会自动运行初始化。在本地 broker 改用新 topic 时，先将 env 中的 `KAFKA_TOPIC` 改为同一值，再按第 10 节定义的 `dc` 执行 `dc run --rm redpanda-init`，确认成功后保存页面配置。该任务固定连接 `redpanda:9092`，**不会创建外部 Kafka 的 topic**。

外部原生 Kafka 示例（替换为真实服务信息）：

```dotenv
KAFKA_ENABLED=true
KAFKA_REST_URL=
KAFKA_BROKERS=kafka-1.example.com:9093,kafka-2.example.com:9093
KAFKA_TOPIC=claude-console.events
KAFKA_TLS_ENABLED=true
KAFKA_SASL_ENABLED=true
KAFKA_SASL_MECHANISM=scram-sha-256
KAFKA_ALLOW_INSECURE_REST=false
```

认证用户名/密码写入对应 `kafka_sasl_username`、`kafka_sasl_password` secret。broker 的 advertised listeners 必须从容器网络可达，目标 topic 需要存在或允许自动创建，账号需要写权限。私有 CA 环境还需要向容器配置受信任 CA，不能假定系统已信任或直接关闭证书验证。

外部 REST Proxy 示例：

```dotenv
KAFKA_REST_URL=https://kafka-rest.example.com
KAFKA_REST_AUTH_MODE=bearer
KAFKA_ALLOW_INSECURE_REST=false
```

Bearer 凭据放 `kafka_api_key`。若用 `basic`，当前适配器使用配置中的 Kafka SASL 用户名/密码作为 Basic 凭据；这两端如果使用不同身份，需选择适合的认证方式或扩展独立 secret，不可混淆。`none` 不会自动复用 broker 的 SASL Basic 认证。

**控制台保存过的配置优先于环境首次默认值。** 日志推送页面的配置写入 PostgreSQL 后，修改 env 不能覆盖已保存的 brokers、REST URL、topic、启停及 SASL 状态。已有实例应在“日志推送”页面修改、保存、刷新重新读取，再点击测试；失败结果不能自动覆盖既有配置。

测试需要看到成功的 partition/offset 确认，不仅是 HTTP 200。例如 REST 返回 `error_code: 3`、`offset: -1` 代表 topic/partition 不存在，不能当作发送成功。还应使用 Kafka 客户端/消费端核对测试消息。切换到外部服务不会自动删除 Compose 内置 Redpanda 及其初始化任务，它们仍属于默认编排依赖。

## 7. 告警中心：真实 Webhook

使用平台管理员打开“告警中心 → 通知渠道”，填写实际可达的 Webhook URL、请求头、JSON 请求体模板并保存。带认证的 URL、请求头和模板在 PostgreSQL 中加密存储，列表不会返回原始秘密值。

自定义模板可使用以下示例，前提是接收方接受此 JSON：

```json
{
  "event_id": "{{event_id}}",
  "event_type": "{{event_type}}",
  "title": "{{alert_title}}",
  "content": "{{alert_content}}",
  "severity": "{{severity}}",
  "url": "{{alert_url}}"
}
```

然后点击渠道“测试”，同时核对投递记录的状态/HTTP 状态及真实接收方收到的 `event_id`。只有本地返回 2xx 不能证明第三方最终展示了通知。将渠道加入启用的告警规则，再测试触发、确认、恢复过程。

后台默认每 10 秒评估规则，不依赖浏览器保持页面打开。失败投递会持久保存，现有实现提供显式“重试”操作，**不是无限自动重试队列**。网络超时、408/425/429/5xx 可重试；禁用渠道或规则应停止后续对应投递。更换已有 Webhook URL 时必须同时重新填写请求头与 body 模板，避免旧凭据被带到新地址。

### Session Key 自动上号 Worker

Gateway 容器内置自动上号执行器，启动后独立轮询 `onboardingQueue`，按启用规则的
账号数/RPM/并发条件领取待处理 SK，应用规则中的分组、策略、请求兼容参数和代理，
再调用现有 Claude onboarding 导入流程。页面显示的 `worker on` 只有在执行器真实
运行时才会出现；停用执行器只会暂停消费，不会删除规则或队列。

Compose 默认启用，以下变量可在 `docker/.env` 覆盖：

```dotenv
ONBOARDING_WORKER_ENABLED=true
ONBOARDING_WORKER_INTERVAL_MS=5000
ONBOARDING_WORKER_CONCURRENCY=1
ONBOARDING_WORKER_FIRST_DELAY_MS=1000
```

修改后重建 Gateway 使进程读取新环境：

```bash
dc up -d --build gateway
dc logs --tail=100 gateway | grep -i onboarding
```

安装器会把这四个变量从持久化 `docker/.env` 明确传给 Compose，外部 Shell 中同名
变量不会覆盖已保存的部署配置。安装完成后的 readiness 检查会验证 Gateway 内置自动上号 Worker 的实时启用/运行状态；
`--skip-verify` 只跳过完整业务验收，仍会执行 Gateway readiness、Worker 与 TLS 检查。

SK 在入队时以部署的 `oauth_token_encryption_key` 加密保存，接口和日志不会返回原文。
升级前已经入队、但仅保存 `session_key_hash` 的历史项无法恢复原 SK；请在控制台重新
导入这些项。上游 Claude、代理、账号额度或凭据失败会保留为失败状态，不会伪造导入成功。
Docker 版按单 Gateway 副本设计；扩展多个副本前需要增加跨实例规则租约。

### 手动新建账号的 OAuth 交换

账号池通过授权链接和 `code#state` 新建账号时，由 Gateway 直接完成 OAuth Token
交换；此流程不依赖 SK 自动上号 Worker。Docker 默认 `OAUTH_HTTP_TRANSPORT=utls`，
Token、profile 与 roles 请求使用镜像内置 `gateway-utls` helper 和 CLIProxyAPI 对齐的
紧凑 ClientHello（无 ALPN，HTTP/1.1）。如果需要回退普通 curl，可设置
`OAUTH_HTTP_TRANSPORT=curl`；此模式也固定 HTTP/1.1 并发送 `Connection: close`，不跟随
通用 curl 默认改为 HTTP/2。
请求超时为 `OAUTH_TIMEOUT_MS=8000`。这两项及可选 OAuth 地址配置在所选部署 env 文件中
修改，重建 Gateway 后生效；仅编辑 env 或重启旧容器不会重新应用容器环境。

`OAUTH_AUTHORIZE_URL`、`OAUTH_TOKEN_ENDPOINT`、`OAUTH_USERINFO_URL`、
`OAUTH_CLIENT_ID`、`OAUTH_REDIRECT_URI`、`OAUTH_SCOPES` 默认留空，使用程序内置的
Claude 配置。`OAUTH_LOGIN_*` / `OAUTH_SETUP_TOKEN_*` 的对应覆写优先于通用值；
`TOKEN_URL` 为 `TOKEN_ENDPOINT` 的兼容别名。不要把控制台公网 URL 当成 OAuth
callback，也不要把通用 OIDC 的 `openid profile email` 示例填入 Claude scopes。
升级前检查此前手工添加但未传入容器的 OAuth 配置：现在这些覆写会实际生效。
出口代理仍通过账号页面的代理绑定选择，不需要设置影响内部服务连接的全局代理变量。

服务器自动化更新当前分支时，在项目目录执行：

```bash
./docker_deploy.sh
# 使用自定义部署文件或跳过业务验收时改为：
# ./docker_deploy.sh --env-file /etc/claude-gateway/production.env --skip-verify
```

脚本快进拉取 `origin/当前分支`，停止并删除本项目容器及三个构建镜像，然后调用安装器重建。它不删除任何 Docker volume，也不改写 `.env`、Gateway secrets 或 issuer secrets；工作区有未提交或未跟踪文件时会先停止。已有部署也可继续手工更新源码后执行：

```bash
./docker_install.sh --skip-verify
# 使用自定义部署文件时改为：
# ./docker_install.sh --env-file /etc/claude-gateway/production.env --skip-verify
```

此命令会重建并更新部署，可能短暂中断请求；保留已有数据库卷、业务配置和 secrets。
`--skip-verify` 仅跳过依赖默认账号密码的完整业务验收，仍检查 readiness、Worker 和 TLS。
不要先卸载、删除卷或更换 `oauth_token_encryption_key`。更新后重新生成授权链接，完成
授权后提交对应的最新 `code#state`；旧授权码不能重复使用。

交换失败时，页面显示分类后的中文原因，响应保留 `code` 和 `upstream_status`：
400 要检查授权码有效性、PKCE 与 callback 配置，403 要核对上游拒绝及所选出口，
429 表示 OAuth Token 端点返回请求受限，可能与服务端限速或出口访问策略有关，
不代表账号额度耗尽；请稍后重试并核对出口。5xx 为上游异常；网络异常/超时没有上游 HTTP 状态。
`oauth_verifier_unavailable` 表示已保存的 PKCE 无法解密，先确认挂载的是原加密密钥，
再重新生成链接。不要通过刷新密钥处理该错误，已有账号凭据也依赖同一密钥。
升级和本地测试通过不能证明云端真实 OAuth 授权成功，仍需以云端实际创建结果验收。

## 总代理与系统监控

Docker 生产部署默认关闭 `ENABLE_DEVELOPMENT_ACCOUNTS`。空库首次启动只创建平台超管 `sys_wutong`，登录入口是 `/admin-login`。总代理、供应商管理员、供应商、观察员和普通用户不预置，由对应上级在控制台创建。已有登录账号的数据库不会被重置，也不会补建超管。

`GET /api/admin/system-monitor/cache` 和 `GET /api/admin/system-monitor/network` 随镜像提供。`SYSTEM_MONITOR_ENABLED` 默认 `false`，网络页保持目标站未启用文案，不会编造 TCP 采样。


## 8. 系统日志、Kibana 与指标范围

默认日志路径：

```text
Gateway 实际 HTTP 请求
  ├─ stdout → Docker 日志（每服务 10 MiB × 5 文件轮换）
  └─ /data/logs/http.ndjson → log-indexer → Elasticsearch → Kibana
```

索引器源码 `server/src/runtime/log-indexer.ts`（容器运行 `server/dist/runtime/log-indexer.js`）读取允许字段，不包含请求体、Authorization、Cookie 或 URL 查询参数。它创建 `Claude Gateway 请求日志` 数据视图及 `claude-gateway-access-*` 每日索引。系统日志视图当前采集 **Gateway HTTP 访问日志**；其他进程和中间件的标准输出及错误输出用 `dc logs` 查看，不应假定都已进入 Kibana。

### 日志索引器参数

Gateway 设置 `HTTP_ACCESS_LOG_FILE=/data/logs/http.ndjson`。源日志默认每个文件 10 MiB，保留 5 个轮换文件，可通过 `HTTP_ACCESS_LOG_MAX_BYTES` 和 `HTTP_ACCESS_LOG_BACKUPS` 调整。写入队列最多 1 MiB；磁盘故障或队列溢出会输出明确错误，标准输出日志仍保留。

| 环境变量 | 默认值 |
| --- | --- |
| `LOG_FILE` | `/source/logs/http.ndjson` |
| `CHECKPOINT_FILE` | `/state/checkpoint.json` |
| `ELASTICSEARCH_URL` | `http://elasticsearch:9200` |
| `KIBANA_URL` | 空；本 Compose 设置为 `http://kibana:5601/admin/kibana` |
| `LOG_INDEX_PREFIX` | `claude-gateway-access` |
| `LOG_RETENTION_DAYS` | `14` |
| `POLL_INTERVAL_MS` | `2000` |
| `PORT` | `18100` |

Gateway 数据卷以 `/source:ro` 挂载，检查点使用独立 `/state` 持久卷。索引器只读源文件；Compose 内部 Elasticsearch/Kibana 通过隔离网络访问。索引器本身不实现外部服务认证，应用的外部 Kibana 控制台代理另由适配器管理。

### 检查点、健康检查与故障处理

只有 Elasticsearch 批量写入的每条记录都确认成功，才原子保存检查点。文档 ID 根据文件 inode、出生时间、字节偏移和原始行计算；中断后重试覆盖同一文档，不重复累计。索引器处理数字后缀轮换文件和没有换行的正在写入记录；非法 JSON、文件截断、HTTP 失败或批量写入部分失败都会使健康检查失败，不跳过错误后声称成功。

`GET /healthz` 仅在初始化成功、最近一次完整轮询成功且距今小于 60 秒时返回 200；失败或停滞返回 503。每次轮询检查 Elasticsearch 集群，状态为 `red` 时不算健康。ILM 按索引创建时间清理超过保留期的每日索引，默认保留 14 天。

源文件也有保留上限。Elasticsearch 中断过久、积压超过源日志轮换窗口时，被删除的老文件无法恢复；应根据流量调整容量并监控索引器健康状态。

### 日志链路核查

使用第 10 节定义的 `dc` 命令：

```bash
dc ps
dc logs --tail=100 log-indexer elasticsearch kibana
```

完成一次真实 Gateway 请求后，核对访问 JSONL、Elasticsearch 文档和 Kibana 数据视图中的同一条记录，包括时间、状态码及稳定文档 ID。重建索引器后应从持久检查点继续，不应重复累计文档。健康检查正常不代表历史日志已全部索引；若积压超过源文件轮换窗口，须记录无法恢复的范围。

### Kibana 访问与监控范围

访问入口是 Gateway 的 `/admin/kibana` 页面与 `/admin/kibana/` 反代子树，只有平台管理员允许访问。内部 Kibana 使用 `/admin/kibana` base path。

外部 Kibana 连接示例：

```dotenv
KIBANA_URL=https://kibana.example.com
KIBANA_UPSTREAM_BASE_PATH=
KIBANA_PROXY_URL=
```

Basic 认证填写 `kibana_username`、`kibana_password`；API key 认证填写 `kibana_api_key`，API key 优先。如果外部 Kibana 自身配置 base path，把它写入 `KIBANA_UPSTREAM_BASE_PATH`。以本应用 `/admin/kibana/` 子路径代理完整 UI 时，外部 Kibana 的 `server.basePath`、`server.rewriteBasePath` 与外部反代必须配套，否则 status API 成功仍可能出现资源路径/登录跳转问题，需实际打开浏览器核验。

这些设置仅切换 Gateway 的 Kibana session/proxy 适配器。默认 `log-indexer` 仍写入内置 Elasticsearch，并向内置 Kibana创建数据视图，**不会自动将日志迁往外部集群**。如果要求外部 Kibana 查看本服务日志，需配置日志采集目标、认证、证书及数据视图；现有 indexer 仅适配内置无认证网络，不能靠修改一个 `KIBANA_URL` 宣称完成外部 ES 接入。

“宿主机监控”在容器中明确标记 `scope=container`：CPU、内存等来自容器可见内核/虚拟机，网络/TCP 来自当前命名空间，磁盘容量来自挂载文件系统；每个容器的真实资源用量来自 Docker Engine stats。macOS Colima 显示的是 Linux VM，不是 macOS 物理宿主；未提供宿主 exporter 时不能声称采到了云主机全部硬件指标。系统不支持的值应显示缺失，不等于 0 用量。

TLS Sidecar 的健康检查和指纹查询只读取 `tls_profiles`，不加载请求日志、账号凭据或其他业务表，避免历史数据增长导致轻量容器内存耗尽。部署验收按 `COMPOSE_PROJECT_NAME` 检查本项目容器，监控页面仍保留完整宿主容器清单；指标遇到启动或重启瞬间的空采样时，最多采集三次，每次间隔 1.25 秒，超过监控缓存有效期。持续缺失或本项目常驻服务处于退出、重启状态时仍然失败，并显示具体服务与故障类别。

## 9. TLS 与 Claude 上游能力边界

镜像内置 **claude-code 2.1.290** CC 模板及指定 TLS YAML。新库安装默认 profile；TLS Sidecar 从同一 PostgreSQL 读取 profile。Compose 默认 `CLAUDE_UPSTREAM_TRANSPORT=utls`，网关按账号绑定的 CC 模板 profile（未绑定时按默认 profile）构建真实 TLS ClientHello；`curl` 仅是可选普通 TLS 传输，不会应用该 profile。uTLS 当前限 HTTPS + HTTP/1.1；不支持的 ALPN/扩展会明确失败。

CLIProxyAPI 2.1.280 CC 伪装模板已移除。更新镜像并启动 Gateway 时，会在同一数据库事务内删除该内置模板，并将引用它的账号、上号规则、队列配置及供应商授权列表迁到 2.1.290 模板。账号凭据、状态、分组、倍率及历史用量保留；其他自定义模板和独立 TLS 配置保留。后续重启不会重新补建该模板。

通过测试端捕获的 ClientHello 已计算出 JA3 `1523504b38f0fae0d881d4b6554aac1b`。FoxIO 标准 JA4 是三段值 `t13d1713h1_5b57614c22b0_6a3d802a7139`；用户提供的四段值作为来源元数据保留，不能宣称与标准 JA4 算法输出相同。此证据验证本地 helper 实际握手，不代表 Anthropic 生产请求已成功。

### 按账号独立 Docker runtime

账号的 `inference_backend=docker` 时，请求经认证 Gateway → runtime controller → 账号专属 worker → Claude 上游；Native 账号不经过这些 worker。运行容器按 `COMPOSE_PROJECT_NAME` 命名空间隔离、只带 SHA-256 账号标识、只读根文件系统、没有宿主绑定挂载、移除全部 Linux capabilities，并提供独立 `/tmp` tmpfs。OAuth token 与绑定出口代理不放入容器环境/标签/日志，仅随单次内部推理请求传递；curl/uTLS 传输会使用请求级私有临时文件并在完成、失败或取消后删除，不应笼统宣称“从不写临时文件”。worker 缺失或 unhealthy 时请求明确失败，不静默回退 Native。安装升级和卸载只清理由本 Compose 命名空间标记的 worker。

管理 API 可查询/启动/重启/停止/删除此 runtime、读取真实运行状态/重启计数及 worker stdout/stderr。交互式 PTY/REPL 不支持，会返回明确错误；该 runtime 是账号隔离的 HTTP 推理 worker，不等同完整 Claude Code CLI 会话容器。运行时网络是 Compose 项目专用 bridge network；Docker daemon 可达且安全策略允许创建容器是必要条件。

已配置 controller 时，账号从 Docker 切换 Native、归档或删除会清理其 worker，停用会停止 worker；PATCH 和批量操作走同样的生命周期逻辑。有活动请求租约时拒绝破坏性操作（409），controller 清理失败时不会把数据库状态提前改为成功。未配置 controller 的 Native 部署仍可独立工作。这些边界有自动化回归；不代表已完成云上多实例并发或所有故障恢复场景验收。系统设置中的 `workers` 数字仍不是任意数量 Gateway 进程的编排器。

### SMTP / 邮件通知

平台管理员在系统设置中打开 SMTP 配置，保存后从数据库读取并用“测试邮件”执行真实 SMTP transaction。密码 AES-GCM 加密保存，读取接口只返回空 password 和是否已配置的标志，不返回密码或密文。密码首尾空白原样保留；空输入保留原密码，专用清除操作要求同时清空用户名。修改主机、端口或用户名时须重填密码或显式清除，避免把旧凭据发送到新目的地；密钥错误导致不可解密时拒绝无密码覆盖，不静默丢弃原密文。

常见配置为 465 + 隐式 TLS，或 587 + 强制 STARTTLS；默认校验证书，测试标志不能关闭生产证书验证。若使用私有 CA，在 Gateway 挂载 PEM 后设置 `NODE_EXTRA_CA_CERTS` 并重建容器，不关闭校验。无数据库 SMTP 配置时可用 `SMTP_HOST`、`SMTP_PORT`、`SMTP_SECURE`、`SMTP_USER`、`SMTP_PASS_FILE`、`SMTP_FROM` 初始化读取；自定义 env/secret 挂载需通过 Compose override 显式加入，已有数据库配置优先。密码文件仅去除一个末尾换行，其他空白不变。

邮件告警渠道与 Webhook 并存；OTP 在生产模式下必须有可用 SMTP，未配置或发送失败均返回失败。验收顺序为保存→刷新重读→测试邮件→接收平台核对→创建规则触发真实告警。生产 SMTP 地址、认证、发件域和收件地址由部署者配置；生产 Webhook 在告警中心填写实际接收地址和所需认证后执行测试，再核对接收平台。必须在实际通知平台与收件箱确认结果，不能仅以发送接口成功判断最终送达。

本地回归已使用真实隐式 TLS/STARTTLS 连接验证凭据、证书拒绝、认证失败和强制 TLS 不可用时不发送 AUTH。实际供应商、SPF/DKIM/DMARC、生产收件箱和最终 Webhook 展示仍需真实凭据验收；SMTP 的 `accepted_by_smtp` 只表示服务器接受，不保证最终入箱。

Docker 镜像包含 vendored Go modules，构建不要求构建阶段直连 Go module proxy。镜像按 Docker `TARGETARCH` 编译 TLS helper；发布前仍应按云服务器实际架构构建并启动验证。

真实 Claude 请求还取决于导入账号/OAuth 凭据、出口代理、额度、上游网络及账号状态。容器部署不会自动携带本机真实账号，也不能凭中间件健康保证上游推理成功。账号池、用量/缓存等端到端数据需以真实请求结果另外验收。

## 10. 常用运维命令

系统页运行信息使用实际 `package.json` 版本、Node 版本、进程启动时间及 uptime。容器标记为
`docker`，构建文件记录实际构建时间；安装脚本在应用部署时记录 UTC `APP_DEPLOYED_AT`。
这三个时间分别代表镜像构建、部署应用、Node 进程启动，不互相冒充。Git 工作区会传入完整
HEAD revision；源码归档缺少 Git 历史时 commit 保持空值，可通过明确的 `APP_COMMIT`
填入对应完整 revision。native 或手工 Compose 未提供部署时间时显示空值，不生成虚构日期。

以下命令在项目根目录的 **Bash 会话**中执行。macOS 默认 zsh 或其他 shell 请先运行 `bash`，再执行整段命令；`common.sh` 使用 Bash 数组，不能直接在 zsh 中 source。`dc` 保证继续使用同一 env、Compose 文件及 secrets 路径，并自动选择 `docker compose` 或 Homebrew 安装的 `docker-compose`。只 `source` 项目内的可信脚本，不会执行 env 文件。

```bash
source docker/scripts/common.sh
ENV_FILE="$PWD/docker/.env"
# 自定义部署时改成当时使用的绝对路径：
# ENV_FILE=/etc/claude-gateway/production.env
resolve_secrets_dir
select_compose
dc() { compose "$@"; }

dc ps
dc logs --tail=100 gateway tls-sidecar log-indexer
dc logs --tail=100 postgres redis redpanda elasticsearch kibana
dc logs --tail=100 redpanda-init
dc exec -T gateway node /app/docker-entrypoint.mjs node /app/docker-verify-deployment.mjs
```

`verify-deployment.mjs` 使用当前平台超管验证登录与身份、写入并清理临时 PostgreSQL/Redis 标记、测试 Kafka ACK、Kibana 反代、自动上号 worker 和菜单读取结构，并退出验证会话。生产空库只预置超管，不会因验收脚本补建其他角色；六角色专项测试记录在 `REFACTOR-VERIFICATION.md`。它不替代逐控件浏览器测试、Webhook 真实接收、所有告警行为或 Claude 真实推理。

常见故障：

| 现象 | 核对方法 |
| --- | --- |
| `permission denied` 读取 secret | 检查专用目录 0700、文件 0444、文件非 symlink、`SECRETS_DIR` 与 Compose 一致；不要修改文件内容解决权限问题 |
| PostgreSQL authentication failed | 已初始化卷的 DB 密码与 secret 是否一致；不要靠删除卷“修复” |
| Kafka ACK 失败 | brokers / advertised listeners / TLS / SASL / topic ACL；检查页面持久化配置是否覆盖 env |
| REST 返回 `error_code: 3` / `offset: -1` | 缺失 topic/partition；查看 `dc logs redpanda-init`，确认本地初始化成功及页面 topic 与 env 一致；外部 broker 需由对应服务预创建 topic |
| Kibana 无法就绪 | ES 集群健康、内存、base path；查看 `dc logs elasticsearch kibana` |
| Elasticsearch 提示 `vm.max_map_count` 过低 | 按 ES 启动日志要求调整服务器内核设置；常见最低值为 262144，修改前检查现有值，Colima 需在 VM 内调整 |
| 日志页面空 | 发起实际 HTTP 请求后检查 indexer health、checkpoint、ES 文档及 Kibana 时间范围；无数据时不应生成伪造日志 |
| Docker 指标不可用 | 宿主 `/var/run/docker.sock` 是否存在且代理可访问；rootless/custom socket 需修改对应挂载；macOS需检查 VM socket |
| `Running container metrics could not be collected` | 查看错误中的服务名、`dc ps -a`、`docker inspect` 的 `RestartCount`/`State.OOMKilled` 及 Docker `oom` 事件；TLS Sidecar 应使用只读 TLS 配置表的新版源码，不能靠跳过验收掩盖持续重启 |
| 改密后安装验收失败 | 默认凭据测试按设计失败；使用现有账号补验收或显式 `--skip-verify`，不要重置数据库 |
| 控制台 HTTP 不可达 | 检查安装输出的实际端口、`PUBLIC_BASE_URL`/`HTTP_PORT`、Docker 已发布端口、云安全组/服务器防火墙及 nginx 日志；内部readyz不能代替公网验证 |

## 11. 备份与还原

备份最低组合是：**PostgreSQL dump + 同时点的 env 配置 + secrets（尤其 OAuth 加密密钥）**。按需备份 Elasticsearch、Kafka 和访问日志卷。Redis 当前存缓存，可以重建，但仍应保留其配置/密码。备份文件含敏感业务数据，存入受控目录，离机备份需加密。

定义上节 `dc` 后，逻辑备份 PostgreSQL（可在线生成一致快照）：

```bash
umask 077
BACKUP_DIR="$PWD/backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
dc exec -T postgres sh -ec 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "$BACKUP_DIR/postgres.dump"
test -s "$BACKUP_DIR/postgres.dump"
cp "$ENV_FILE" "$BACKUP_DIR/deployment.env"
tar -C "$SECRETS_DIR" -czf "$BACKUP_DIR/secrets.tar.gz" .
```

备份完成还应在独立还原环境执行 `pg_restore --list` 和恢复演练，不能仅看文件大小。

将 PostgreSQL dump 还原到**明确选定的目标部署**。以下 `--clean` 会删除该目标库中 dump 包含的现有对象；先停止应用写入并备份目标库，不能误对正在使用的唯一数据库执行：

```bash
dc stop gateway tls-sidecar log-indexer
dc exec -T postgres sh -ec \
  'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --no-acl --exit-on-error' \
  < /secure/backup/postgres.dump
# 在重新启动之前，恢复与该 dump 匹配的 oauth_token_encryption_key。
# 数据库登录密码需与目标 PostgreSQL 实际角色密码一致，不能盲目覆盖其 secret。
dc up -d --wait --wait-timeout 900
```

还原后验证账号/角色、配置及加密凭据可读取；不要输出解密值。备份中账号已经改密时，不能直接使用默认密码测试证明恢复成功。

完整迁移同一版本的所有卷时，先停整栈，再做离线卷备份，避免对正在写入的数据库文件直接打包。例如备份当前 PostgreSQL 卷（先定义 `dc`）：

```bash
POSTGRES_CONTAINER="$(dc ps -q postgres)"
POSTGRES_VOLUME="$("${DOCKER_COMMAND[@]}" inspect "$POSTGRES_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}')"
test -n "$POSTGRES_VOLUME"
dc stop
"${DOCKER_COMMAND[@]}" run --rm --user 0 \
  --mount "type=volume,src=$POSTGRES_VOLUME,dst=/volume,readonly" \
  --mount "type=bind,src=$BACKUP_DIR,dst=/backup" \
  alpine:3.20 sh -ec 'tar -C /volume -czf /backup/postgres-volume.tar.gz .'
dc up -d --wait --wait-timeout 900
```

同理可按真实挂载名备份其他卷。文件级恢复仅用于已停止、兼容版本的目标卷；大版本升级使用数据库/服务官方迁移工具，不能直接替换数据目录。macOS与Linux权限、架构不同也需还原演练。不要运行全局 `docker system prune --volumes` 作为项目卸载。

## 12. 一键卸载

保留所有数据和密钥的卸载：

```bash
./docker_uninstall.sh
# 自定义部署时必须使用同一个配置文件：
./docker_uninstall.sh --env-file /etc/claude-gateway/production.env
```

停止并删除当前 Compose 项目的容器、网络，以及本项目构建的 `claude-gateway:local` 和 `claude-license-issuer:local` 镜像；保留数据卷、env、secrets、源码和 Postgres/Redis/Kafka/Elasticsearch 等共享基础镜像。再次运行安装脚本会重建应用镜像并复用原数据。Docker Engine 和其他项目不删除。

明确要删除本项目全部数据卷时：

```bash
./docker_uninstall.sh --purge
# 交互输入 PURGE；自动化环境需显式：
./docker_uninstall.sh --purge --yes
```

`--purge` 仍保留 env、secrets 和源码，避免加密密钥被意外连带删除。先完成并校验备份，再执行数据卷清理。

## In-place stack refactor (2026-10)

- Edge image: **nginx:1.27.5**, built by `docker/web.Dockerfile`; root `nginx.conf` serves the single Vite JS/CSS bundle directly. `/api/*` and `/v1/*` keep their paths and support unbuffered SSE. `/admin/kibana/*` still passes Gateway authorization.
- Gateway image: **node:22.22.3-bookworm-slim**, built by `server/Dockerfile`; Express entrypoint is `/app/server/dist/index.js`. Original OAuth, uTLS, proxy, onboarding, billing and runtime modules remain under `/app/src/backend` as the image compatibility layout.
- Gateway port **3000 is never published**. Host port `HTTP_PORT` (default 18080) is served only by nginx. The independent issuer retains its original configured host port.
- Redis, both PostgreSQL databases, Redpanda, Elasticsearch/Kibana, TLS sidecar, account-runtime controller, Docker metrics and log-indexer remain containerized.
- Reinstall using `./docker_install.sh --public-url http://152.53.53.64:18080` for a NEW configuration, or `./docker_install.sh` for an existing configuration. Do not delete database volumes or encryption keys during an upgrade.
- Installer verification checks the initial/current **platform administrator**, not five pre-created role accounts. Full six-role UI/API acceptance requires creating those roles through their parent consoles.
- Keep `jwt_secret` and `oauth_token_encryption_key` with the database backups. Rotating `jwt_secret` intentionally invalidates active console tokens but does not change model API keys.
- Default uninstall removes this project's containers and its three built images (`claude-gateway:local`, `claude-gateway-web:local`, `claude-license-issuer:local`), retaining persistent volumes and secrets. `--purge --yes` deletes only this Compose project's data volumes; it does not run any global prune.


The root `docker-compose.yml` includes the existing deployment with `project_directory: ./docker` and `docker/.env`; use it only after the installer has created that file and secrets, with `docker compose --env-file docker/.env -f docker-compose.yml ...`. The explicit env flag is required to preserve custom Compose project names and data-volume identity. The canonical manual command remains `docker-compose --env-file docker/.env -f docker/compose.yml ...` (or `docker compose` where the plugin is installed). Neither entrypoint targets the cloud server implicitly: execute it in `/www/wwwroot/cc-gateway` on that server.
