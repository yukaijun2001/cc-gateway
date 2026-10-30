# 应用源码

本目录包含严格 TypeScript 控制台、原路径兼容入口、回归基线与运行配置。后端业务实现位于 `../server/src/`，经 TypeScript 编译后运行；服务端是本项目实现，不是其他网站的私有服务端源码。

## 目录职责

| 路径 | 用途 |
| --- | --- |
| `main.tsx`、`App.tsx`、`router.tsx` | React/Redux 入口及原路由树装配 |
| `pages/`、`components/`、`shell/` | 业务页面、共享控件和六角色控制台 |
| `api/`、`store/` | 资源 DTO、统一 fetch、Redux slice 与 thunk |
| `index.css`、`styles/` | Tailwind v4 CSS-first、原主题和业务样式 |
| `server.mjs` | 启动 `../server/dist/index.js` 的原 CLI 入口 |
| `backend/` | 原 `.mjs` 导入路径的轻量重导出；业务实现位于 `../server/src/` |
| `source/parts/`、`source/local-overrides/` | 冻结的迁移前页面与已有修正，用于行为差分和来源校验 |
| `public/` | 原 HTML/CSS/字体/基线 bundle 与 YAML 第三方依赖；生产静态产物来自根 `dist/` |
| `fixtures/` | Claude Code 2.1.280 请求模板和 TLS YAML 默认配置 |
| `sidecar/` | TLS sidecar 原入口兼容；容器运行编译后的 TS 服务 |
| `build.mjs` | 历史基线拼装工具；不是当前生产构建命令 |

`fixtures/cc-2.1.280-template-11tools.json` 与 `fixtures/claude-code-2.1.280-tls-fingerprint.yaml` 都是生产运行依赖，不应删除或随意替换；请求模板加载时会核对内容摘要。

## 构建与启动

固定运行版本 Node.js 22.22.3。前端与后端生产业务源码使用 strict TypeScript；构建脚本、测试、兼容启动入口、冻结基线和第三方包不计作业务 TS 源码。完整验证范围见总验收记录。

从仓库根目录执行：

```sh
npm ci
npm --prefix src ci
npm --prefix server ci
npm --prefix server run build
npm run build
npm test
./start.sh
```

云部署继续使用根 `docker_install.sh`。原 `npm --prefix src run verify:fresh` 现检查单 JS/CSS 和全部前端构建输入摘要，过期产物会报错。详见 `../docs/refactor/STATUS.md`。

直接启动默认监听 `127.0.0.1:3000`，可通过 `HOST`、`PORT` 或 `--host`、`--port` 参数调整。整套容器部署使用项目 `docker/` 下的部署配置，主项目对外端口为 `18080`；它与直接运行 Node.js 的默认端口不同。

当前 `npm run build` 生成根目录 `dist/`，包含一个应用 JS 和一个应用 CSS；不再生成或加载旧 `public/assets/app-local.js`。`verify:fresh` 校验生产产物的输入摘要和结构，不修改文件。修改源码后应重新构建，不要编辑生成文件。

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

业务改动应落在 `pages/`、`components/`、`api/`、`store/`、`shell/` 等 TypeScript 模块。现有 HTML 元素、className、文案、交互与权限守卫作为迁移契约保留；不要再通过修改捕获 bundle 或 `source/local-overrides/` 添加功能。

`source/parts/` 的 618 份原片段及已有 override 是冻结回归输入；`slices.json` 保存来源 SHA-256。`baseline/frontend/migration/preserved-console.mjs` 和各 seam/fixture 用于检查原实现与新模块的行为等价，不能删除这些基线来让测试通过。

`public/` 的历史 bundle 不是当前浏览器入口。资产构建仅复制 favicon 和原字体文件；TLS YAML 的既有第三方 parser 作为显式模块依赖参与应用打包，不独立加载旧业务 bundle。修改样式须通过 CSS-first 声明等价与构建检查。

## 后端模块与接口约定

业务实现位于 `../server/src/`：

| 目录 / 模块 | 职责 |
| --- | --- |
| `index.ts`、`app.ts`、`runtime/gateway-runtime.ts` | 启动、Express 装配、网关生命周期 |
| `routes/` | 认证、客户端、管理、资源、扩展接口与监控 |
| `services/backend-service.ts`、`console-auth.ts`、`console-sessions.ts` | 用户、客户端 Key、bcrypt、HS256 JWT 与会话撤销 |
| `domain/claude-gateway.ts`、`services/request-billing.ts` | Claude Messages、账号租约、用量与计费 |
| `domain/` | 配置、模型价格、OAuth/导入、代理、上号、监控和集成 |
| `db/` | PostgreSQL 关系仓储、连接池、纯 SQL migrations |
| `runtime/` | TLS sidecar、Docker 控制器、metrics proxy、log indexer、文件 worker |

`backend/` 中原 `.mjs` 路径仅重导出这些编译实现，保留模块身份和现有调用者兼容性。不要在重导出文件重新增加业务逻辑，也不要在未审计运行时路径解析前删除兼容目录。代理连接检测是运行功能，不是可移除的测试代码。

密码使用 bcrypt；控制台会话使用 HS256 JWT 并继续校验服务端会话撤销与当前角色。Claude 数据面仍通过 `sk-` 密钥认证。HTTP 层、权限与业务模块保持原验证顺序；错误状态与 body 按既有对外契约处理，不将失败操作伪装为成功。公开配置不得泄露解密凭据。

## 持久化与配置

- JSON 默认路径为 `src/.data/state.json`，通过 `DATA_FILE` 覆盖。写入采用原子替换、相邻 `.bak` 备份、状态版本迁移和跨进程文件锁，默认文件权限为 `0600`；事务持锁重新读取状态，避免覆盖其他写入。运行数据、备份及部署密钥不属于可清理的构建产物。
- PostgreSQL 使用 `STORAGE_BACKEND=postgres`（兼容 `PERSISTENCE_BACKEND=postgres`）和 `DATABASE_URL`（也接受 `POSTGRES_URL`）。生产必须配置 PostgreSQL；选择文件存储时启动会拒绝。非生产隔离开发/测试仍保留原 JSON 仓储行为。
- PostgreSQL 使用 `../server/src/db/migrations/` 中的关系表结构、UUID 主键和 timestamptz。迁移执行器校验 SQL 摘要并在事务中升级；检测到旧非空 `backend_state` 时停止，不会自动删库或导入。当前部署针对已确认的空项目。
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
