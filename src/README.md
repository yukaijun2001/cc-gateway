# 应用源码

本目录包含管理控制台前端、Node.js HTTP 服务及后端业务模块。服务端是依据客户端接口契约实现的本地后端，不是目标网站的私有服务端源码。

## 目录职责

| 路径 | 用途 |
| --- | --- |
| `server.mjs` | HTTP 入口：静态资源、登录会话、管理 API、Claude Messages 网关及健康检查 |
| `backend/` | 权限、业务逻辑、持久化、账号管理及外部服务适配器 |
| `source/parts/` | 按清单顺序重组的 618 份前端源码片段 |
| `source/local-overrides/` | 本地功能修改及其构建清单 |
| `public/` | 实际向浏览器提供的 HTML、脚本、样式、字体和图片 |
| `fixtures/` | Claude Code 2.1.280 请求模板和 TLS YAML 默认配置 |
| `sidecar/` | TLS 配置状态探测服务 |
| `build.mjs` | 校验源码片段并生成前端脚本 |

`fixtures/cc-2.1.280-template-11tools.json` 与 `fixtures/claude-code-2.1.280-tls-fingerprint.yaml` 都是生产运行依赖，不应删除或随意替换；请求模板加载时会核对内容摘要。

## 构建与启动

需要 Node.js 20 或更高版本。在本目录执行：

```sh
npm ci
npm run build
npm run verify:fresh
npm start
```

直接启动默认监听 `127.0.0.1:3000`，可通过 `HOST`、`PORT` 或 `--host`、`--port` 参数调整。整套容器部署使用项目 `docker/` 下的部署配置，主项目对外端口为 `18080`；它与直接运行 Node.js 的默认端口不同。

构建同时生成 `public/assets/index-CSkK2mlg.js` 与 `public/assets/app-local.js`，页面实际加载后者。`verify:fresh` 只核对产物是否与当前源码一致，不修改文件。修改前端后应重新构建，不要只编辑生成文件。

`GET /healthz` 检查进程存活；`GET /readyz` 检查状态存储与配置的缓存连接。健康检查成功不代表外部服务已可用。

### 自动上号执行器

服务进程会在启动后运行 Session Key 队列执行器。它按启用的“自动上号规则”
评估条件，从 `onboardingQueue` 原子领取 `pending` 项，使用队列项配置导入账号，
并把结果写入 `imported`、`failed`、`duplicate` 或 `sk_invalid` 状态；执行记录可从
管理接口的 `runs` 和 `queue-events` 读取。状态页的 `worker on/off` 来自执行器的
实时状态，不是静态开关。

默认配置如下，可通过环境变量调整：

| 环境变量 | 默认值 | 说明 |
| --- | ---: | --- |
| `ONBOARDING_WORKER_ENABLED` | `true` | 设为 `false` 时保留规则和队列，但不消费任务 |
| `ONBOARDING_WORKER_INTERVAL_MS` | `5000` | 轮询间隔（毫秒） |
| `ONBOARDING_WORKER_CONCURRENCY` | `1` | 单进程并发领取数量 |
| `ONBOARDING_WORKER_FIRST_DELAY_MS` | `1000` | 启动后首次轮询延迟 |

Session Key 会在入队时使用 `OAUTH_TOKEN_ENCRYPTION_KEY` 加密保存；API 和日志只展示
哈希提示，不返回原始凭据。旧版本已经入队的记录若只有 `session_key_hash` 而没有
加密凭据，无法从哈希还原，需在控制台重新导入 SK。

Docker 版默认只运行一个 Gateway 副本；不要直接把 Gateway 横向扩展到多个副本，
除非先为规则调度增加共享租约，否则多个进程可能同时评估同一条规则。Worker 的
优雅停止等待正在进行的导入，Docker 部署为此配置了 120 秒停止宽限期；异常退出后
超过 15 分钟的 `running` 队列项会在下一轮自动恢复。

## 前端修改规则

`source/parts/` 下的 618 份声明级片段依赖共享作用域和既定求值顺序，不是独立 ES 模块，不能单独加载或随意重排。`source/parts/slices.json` 记录顺序、连续偏移、字节数及 SHA-256；构建时逐项校验。

优先在 `source/local-overrides/` 修改本地功能，将同名替换文件登记到 `source/local-overrides/manifest.json` 的 `parts` 数组；`imports` 用于登记附加模块导入。当前清单登记 10 份覆盖片段，未登记文件不会进入构建。直接修改原始片段时，必须同步更新 `slices.json`。

| 路径 | 内容 |
| --- | --- |
| `source/parts/071-G9.js` | 侧栏导航与权限可见性 |
| `source/parts/080-fK.js` | 管理后台登录 |
| `source/parts/282-Dee.js` | OAuth 账号池 |
| `source/parts/608-_be.js` | 已归档账号 |
| `source/parts/612-Sbe.js` | 供应商用量 |
| `source/parts/616-Mbe.js` | 前端路由树 |
| `source/local-overrides/manifest.json` | 实际启用的本地覆盖及模块导入 |

阅读组件前先查看覆盖清单；存在同名覆盖时，浏览器执行覆盖版本。基线产物 `public/assets/index-CSkK2mlg.js` 不包含本地覆盖，实际页面脚本 `public/assets/app-local.js` 包含登记的覆盖与导入。样式、字体、图片及独立辅助脚本仍由 `public/` 提供，不能用源码片段替代或删除。

`verify:fresh` 比较两份产物与当前源码，发现过期产物时应重新构建再检查；它不启动服务，也不验证外部业务连接。

## 后端模块与接口约定

以下文件均位于 `backend/`：

| 模块 | 职责 |
| --- | --- |
| `service.mjs`、`router.mjs` | 登录会话、用户、客户端 Key 及通用接口 |
| `schema.mjs`、`store.mjs`、`adapters.mjs` | 状态结构与迁移、JSON/PostgreSQL 存储、Redis 缓存 |
| `extended-api.mjs`、`new-build-api.mjs` | 管理控制台扩展接口 |
| `monitoring-api.mjs`、`integrations.mjs` | 观测配置与外部集成 |
| `console-data.mjs`、`vendor-usage-queries.mjs` | 统计与用量查询 |
| `claude-gateway.mjs`、`gateway-billing.mjs` | Claude Messages 转发、账号租约及用量计费 |
| `account-runtime-client.mjs` | 独立账号运行时控制器客户端 |
| `alert-scheduler.mjs`、`usage-refresh-scheduler.mjs` | 告警调度与账号用量刷新 |
| `smtp.mjs`、`kibana-adapter.mjs`、`license-service.mjs` | 邮件、Kibana 代理及授权适配 |
| `secrets.mjs` | 环境变量、密钥文件与 Vault 密钥读取 |

`proxy-test-runs.mjs` 是代理连接检测的业务实现，不是可移除的测试文件。

密码使用 scrypt 摘要，会话和客户端 Key 按摘要存储。HTTP 入口负责请求与会话解析，接口及业务模块执行权限和输入校验。新增接口应沿用 `BackendError.status`、`code` 及既有响应约定，不对失败操作返回虚构成功。配置响应应使用对应模块的公开数据结构，不直接返回持久化内部状态或解密凭据。

## 持久化与配置

- JSON 默认路径为 `src/.data/state.json`，通过 `DATA_FILE` 覆盖。写入采用原子替换、相邻 `.bak` 备份、状态版本迁移和跨进程文件锁，默认文件权限为 `0600`；事务持锁重新读取状态，避免覆盖其他写入。运行数据、备份及部署密钥不属于可清理的构建产物。
- PostgreSQL 使用 `STORAGE_BACKEND=postgres`（兼容 `PERSISTENCE_BACKEND=postgres`）和 `DATABASE_URL`（也接受 `POSTGRES_URL`）。`STORAGE_BACKEND` 优先于 `PERSISTENCE_BACKEND`；两者未设置但存在 `DATABASE_URL` 时自动选择 PostgreSQL，否则使用 JSON。显式选择 `json` 时仍使用 JSON。
- PostgreSQL 将业务状态保存在默认 `backend_state` 表的单个 JSONB 文档中，通过事务和 `SELECT ... FOR UPDATE` 行锁更新，并在初始化时迁移状态版本；可用 `POSTGRES_STATE_TABLE` 调整表名。
- `REDIS_URL` 启用 Redis 缓存；不配置时使用 `NullCache`。Redis 不是业务状态的唯一数据源。
- 独立调用 `backend/index.mjs` 的 `createBackend()` 时，JSON 默认路径是 `src/data/backend.json`，通过 `REBUILD_DATA_FILE` 或函数参数覆盖，与 HTTP 服务默认值不同。

服务通过环境变量、`*_FILE`、挂载密钥目录及配置后的 Vault KV v2 读取外部连接配置，显式环境值优先。凭据加密依赖 `OAUTH_TOKEN_ENCRYPTION_KEY` 等部署密钥；生产环境应稳定保存密钥并与持久化数据共同备份。开发环境未提供 OAuth 加密密钥时，会在数据目录旁创建本地密钥文件；这不是生产密钥管理方案。丢失原密钥不能靠重启恢复，也不能用新密钥覆盖来消除解密错误。

本地六角色初始化账号需显式设置 `ENABLE_DEVELOPMENT_ACCOUNTS=true`，生产环境还要求 `ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION=true`。Docker 生产部署默认关闭该开关，空库只创建超管 `sys_wutong`；已有登录账号不会被重置或补建。

## 运行注意

- Claude 网关入口为 `POST /v1/messages` 和 `POST /v1/messages/count_tokens`，同时支持 `/api/v1/` 别名。真实推理需要有效账号、可达上游及相应运行配置。
- `CLAUDE_UPSTREAM_TRANSPORT` 选择上游传输方式。普通 `curl` 不会自动应用保存的自定义 ClientHello；`utls` 需要可执行的 Go 传输程序及 `UTLS_TRANSPORT_BIN`。保存 TLS YAML 不等于实际握手已符合指纹。
- `npm run start:sidecar` 启动配置探测服务，默认监听 `127.0.0.1:39090`。主服务通过 `TLS_SIDECAR_PROBE_URL` 或 `TLS_SIDECAR_URL` 找到它。Sidecar 显示配置状态，不是实际握手验证结果。
- Docker 账号运行时依赖运行时控制器与 Docker 环境；单独启动 Node.js 不会自动建立这些依赖。
- Kafka、Webhook、SMTP、Kibana 和在线授权均依赖对应服务与凭据。Kafka 支持原生 KafkaJS broker 或 REST Proxy，broker SASL 与 REST 认证是不同配置，不应混用。未配置、不可达或认证失败应按真实接口结果处理。
- 对外部署需核对 `COOKIE_SECURE`、`TRUST_PROXY`、`CORS_ORIGINS` 与实际反向代理/TLS 设置，并使用持久化数据卷和稳定密钥。

## 本地备份与恢复

JSON 存储应先停止服务或暂停所有写入，再备份实际 `DATA_FILE`、相邻 `.bak` 及对应部署密钥。默认本地运行可从项目根目录执行 `./stop.sh`；不要在服务仍写入时直接覆盖状态文件。备份应加密并保存到独立位置，先在隔离路径验证能正常读取。

恢复前先保留当前文件，确认进程已停止，再同时恢复状态及匹配的加密密钥并保留原权限；启动后核对 `/healthz`、`/readyz` 和登录后的实际数据。PostgreSQL 使用数据库自身的备份恢复工具，Redis 缓存不能代替业务数据备份。

云服务器的数据卷备份、还原及密钥恢复步骤统一见 [容器部署与运维](../docker/README.md#11-备份与还原)；初始化账号见 [账号与登录入口](../docs/DEVELOPMENT-ACCOUNTS.md)。
