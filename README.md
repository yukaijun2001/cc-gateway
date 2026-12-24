# Claude Gateway 项目

这是 Claude Gateway 控制台项目。严格 TypeScript 前端位于 `src/`，API、业务、数据库与运行服务位于 `server/src/`，容器部署位于 `docker/`。

本轮是**原地技术迁移**：保留原页面结构、角色权限和业务逻辑，不是另建控制台。控制台视觉样式已按新的组件风格重新设计，不再冻结原 CSS，见 [CSS-first 样式说明](docs/refactor/CSS-FIRST.md)。前后端应用业务已迁入 strict TypeScript，生产前端使用静态模块组合；原页面片段仅作差分测试基线。Docker 使用 nginx 1.27.5 + Express + PostgreSQL 关系表，并保留原中间件与 worker。源码迁移、运行验收和未验证的外部服务分开记录，见 [迁移验收记录](docs/refactor/STATUS.md)。

## Docker 部署

主项目使用 Docker Compose 部署，包含 Gateway、内置授权签发器及其独立数据库、PostgreSQL、Redis、Kafka 兼容服务、Elasticsearch/Kibana、TLS sidecar 和监控适配器。根目录一键安装会先启动授权签发器，再启动 Gateway，并自动绑定当前实例完成在线授权。若需要由发行方单独托管授权签发器，仍可使用 [`docker/license-issuer/README.md`](docker/license-issuer/README.md) 的独立部署方式。

本仓库根目录就是 `cc-gateway-project/`，部署时复制或克隆整个仓库目录，不要只复制 `docker/` 子目录。以下示例假定仓库放在服务器的 `/www/wwwroot/cc-gateway`：

```bash
cd /www/wwwroot/cc-gateway
./docker_install.sh
```

项目入口仅使用 HTTP，不启用 HTTPS，也不会占用宿主机 `443`。不传公网地址时，安装脚本会自动探测服务器的公网 IPv4，并优先使用 HTTP `18080` 端口；若端口已被占用，会选择后续可用端口并同步更新访问地址。首次部署完成后，按脚本输出的 `http://公网IP:端口` 访问控制台，并在云安全组及服务器防火墙开放该 TCP 端口。如果公网地址无法自动探测，可显式指定：

```bash
./docker_install.sh --public-url http://公网IP:18080
```

卸载服务并删除本项目构建的镜像，同时保留数据库卷、配置和密钥：

```bash
./docker_uninstall.sh
```

只有明确要删除本项目持久化数据时才使用 `./docker_uninstall.sh --purge --yes`。全新生产数据库仅初始化原超管，其余角色按原业务由上级创建；已有密码和角色不会被部署脚本重置。本地 JSON 数据不会自动导入 Docker PostgreSQL。当前关系表迁移针对已确认的空项目；检测到旧非空 `backend_state` 时会停止，不会自动清空或覆盖。部署说明见 [`docker/README.md`](docker/README.md)，账号入口见 [`docs/DEVELOPMENT-ACCOUNTS.md`](docs/DEVELOPMENT-ACCOUNTS.md)。

## 本地运行

```bash
./start.sh
./stop.sh
```

本地开发服务器默认监听 `http://127.0.0.1:3000`。启动时可用 `HOST` 或 `PORT` 环境变量调整监听地址和端口。运行状态与日志保存在 `src/.data/`。

## 项目结构

- `src/`：TypeScript 前端，以及 Claude Code 2.1.290 的内置模板和指纹配置。
- `server/src/`：TypeScript API、领域/业务服务、SQL 迁移与运行服务。
- `server/compat/`：保留原启动入口和模块路径的兼容层。
- `public/`：favicon 与自托管字体，由构建原样复制到 `dist/`。
- `scripts/`：前端构建插件（静态资源、预压缩）、构建输入摘要与产物校验。
- `docker/`：Compose 编排、Docker 镜像、部署脚本、运行服务，以及本地中间件编排。
- `docker/license-issuer/`：独立授权签发服务及其安装、卸载脚本。
- `docs/`：六角色开发账号、生产初始化规则及迁移验证记录。
- `docker_install.sh`：首次部署入口。
- `docker_deploy.sh --branch baota --app-only`：日常定向更新，只拉取最新代码并重建 Gateway/Web，保留中间件和已有授权，无需部署登录或 2FA；网页登录规则不变。
- `docker_deploy.sh`：完整部署，更新项目服务和配置，保留全部数据卷、配置和密钥；开启 2FA 时在容器就绪后按提示验证管理员。
- `docker_uninstall.sh`：停止服务并删除本项目构建镜像，默认保留数据。
- `start.sh`、`stop.sh`：本地启动和停止入口。

## Fable 5.2 计费

`claude-fable-5-2` 内置 Standard、Fast 与 Batch 费率。Fast 按上游实际速度结算，保留分组倍率与缓存 TTL；Batch 提供费率试算，当前同步 Messages 接口不执行异步 Batch。升级保留已有自定义定价。费率、试算、验收与部署方法见 [Fable 5.2 计费说明](docs/fable-5-2-pricing.md)。

## Claude Opus 5.6 / Sonnet 5.6 定价

`claude-opus-5-6` 与 `claude-sonnet-5-6` 内置 2026-12-21 生效的 Standard 费率，并加入模型探测候选与请求兼容改写（自适应思考、强制工具调用与采样参数规整、128K 输出上限）。官方费率、Batch/Fast 说明与验证见 [Opus 5.6 / Sonnet 5.6 定价说明](docs/claude-opus-5-6-sonnet-5-6-pricing.md)。

## 账号容量排队与 Retry-After

账号在途并发耗尽时，网关会先做有界等待（`CLAUDE_ACCOUNT_WAIT_MS`，默认 `5000ms`，`0` 关闭），拿到空闲并发或等待超时才返回 `503 account_concurrency_exhausted`。同进程 lease 释放会立即唤醒等待者；`Retry-After` 按账号最近观测耗时与在途 lease 年龄估算并限制在 `1–30` 秒。客户端等待期间断开时不会占用账号 lease。配置、行为与验证见 [账号容量排队说明](docs/account-capacity-queue.md)。

## 构建检查

```bash
npm ci
npm --prefix src ci
npm --prefix server ci
npm --prefix server run build
npm run build
npm test
```

`npm run build` 对前端业务及静态组合入口执行 strict 类型检查，并验证单 JS/CSS、Tailwind v4 层与 `@property` 注册及构建输入摘要；不再校验与原 CSS 声明等价。后端由独立 server 构建检查。兼容启动文件和第三方包不属于业务实现；构建通过也不代表外部接口已通过实测。部署脚本保留健康和依赖检查；业务代理连接测试等运行功能也保留。不要删除 `src/fixtures/`、真实环境配置、密钥或持久化数据卷。旧的冻结前端基线（`baseline/frontend/`：捕获 bundle、源码片段、seam 与差分用例）已随 UI 重构移除，`src/` 是唯一的前端源码。

## 专项说明

- [应用源码与本地维护](src/README.md)：前后端模块、构建规则、配置和本地备份。
- [容器部署与运维](docker/README.md)：服务器安装、升级、中间件和数据卷备份。
- [初始化账号与登录入口](docs/DEVELOPMENT-ACCOUNTS.md)：六角色开发账号及生产初始化规则。
- [独立授权签发服务](docker/license-issuer/README.md)：授权服务的部署与签发操作。
- [系统与授权配置](docker/SYSTEM-LICENSE.md)、[TLS 传输](docker/TLS-TRANSPORT.md)、[部署验收清单](docker/ACCEPTANCE.md)：相应专项配置与验收要求。
