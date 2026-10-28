# Claude Gateway 项目

这是 Claude Gateway 控制台项目。应用源码位于 `src/`，容器化部署文件位于 `docker/`。项目仅保留构建、运行和部署需要的文件及运维文档。

## Docker 部署

主项目使用 Docker Compose 部署，包含 Gateway、内置授权签发器及其独立数据库、PostgreSQL、Redis、Kafka 兼容服务、Elasticsearch/Kibana、TLS sidecar 和监控适配器。根目录一键安装会先启动授权签发器，再启动 Gateway，并自动绑定当前实例完成在线授权。若需要由发行方单独托管授权签发器，仍可使用 [`docker/license-issuer/README.md`](docker/license-issuer/README.md) 的独立部署方式。

本仓库根目录就是 `cc-gateway-project/`，部署时复制或克隆整个仓库目录，不要只复制 `docker/` 子目录。以下示例假定仓库放在服务器的 `/opt/cc-gateway-project`：

```bash
cd /opt/cc-gateway-project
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

只有明确要删除本项目持久化数据时才使用 `./docker_uninstall.sh --purge --yes`。全新数据库会初始化项目约定的五个账号；升级时保留已有密码和角色。本地 JSON 数据不会自动导入 Docker PostgreSQL。部署说明见 [`docker/README.md`](docker/README.md)，账号入口见 [`docs/DEVELOPMENT-ACCOUNTS.md`](docs/DEVELOPMENT-ACCOUNTS.md)。

## 本地运行

```bash
./start.sh
./stop.sh
```

本地开发服务器默认监听 `http://127.0.0.1:3000`。启动时可用 `HOST` 或 `PORT` 环境变量调整监听地址和端口。运行状态与日志保存在 `src/.data/`。

## 项目结构

- `src/`：前端资源、后端实现、构建输入及内置 Claude Code 2.1.280 配置。
- `docker/`：Compose 编排、Docker 镜像、部署脚本及运行服务。
- `docker/license-issuer/`：独立授权签发服务及其安装、卸载脚本。
- `infra/`：本地 `start.sh` 使用的中间件编排和 Webhook 接收服务。
- `docs/`：五角色初始化账号与登录入口说明。
- `docker_install.sh`、`docker_uninstall.sh`：云服务器部署和卸载入口。
- `start.sh`、`stop.sh`：本地启动和停止入口。

## 构建检查

```bash
cd src
npm ci
npm run build
npm run verify:fresh
```

`verify:fresh` 校验生成的前端产物与源码一致，不代表外部接口已通过实测。部署脚本保留健康和依赖检查；业务代理连接测试等运行功能也保留。不要删除 `src/fixtures/`、`src/source/`、真实环境配置、密钥或持久化数据卷。

## 专项说明

- [应用源码与本地维护](src/README.md)：前后端模块、构建规则、配置和本地备份。
- [容器部署与运维](docker/README.md)：服务器安装、升级、中间件和数据卷备份。
- [初始化账号与登录入口](docs/DEVELOPMENT-ACCOUNTS.md)：五角色账号及初始化规则。
- [独立授权签发服务](docker/license-issuer/README.md)：授权服务的部署与签发操作。
- [系统与授权配置](docker/SYSTEM-LICENSE.md)、[TLS 传输](docker/TLS-TRANSPORT.md)、[部署验收清单](docker/ACCEPTANCE.md)：相应专项配置与验收要求。
