# Docker 授权签发服务

这是由发行方独立运营的授权签发服务。RSA 签名私钥和 PostgreSQL 数据始终保存在发行方控制的基础设施上。客户的 Gateway 部署只接收验证公钥、绑定到确切客户／实例／应用的专属 API 凭证，以及一次性激活码。该服务与主项目分别部署：主项目默认使用 `18080` 端口，本授权服务默认使用 `8787` 端口。

## 源码与本地构建

实现位于 `src/issuer.ts`，独立启用 strict TypeScript；Docker 多阶段构建后运行 `dist/issuer.js`，运行依赖仍只有 `pg`。旧的 `node issuer.mjs ...` 命令保持兼容，避免破坏已有安装脚本。

```bash
npm ci
npm run build
npm test
# 可选：在专门的临时 PostgreSQL 数据库验证真实事务和 CLI；不得填生产库。
ISSUER_TEST_DATABASE_URL=postgresql://localhost/ISOLATED_TEST_DB npm test
```

未提供测试数据库时，两项 PostgreSQL 测试会明确跳过，不代表已验证数据库行为。

## 部署

运行条件：已安装 Docker 的主机、Docker Compose v2、能够通过 HTTPS 访问公网 IP 查询服务，以及一个已开放的 TCP 端口（默认 `8787`）。本部署使用 `http://IP:PORT` 形式的 HTTP 地址；PostgreSQL 不向宿主机发布端口。HTTP 不加密传输中的 Bearer 凭证，因此应尽可能通过云防火墙将入站访问限制为 Gateway／客户端的 IP。

将项目复制到发行方服务器后，无需参数即可运行安装脚本。脚本通过两个独立的公网 IP 查询服务（`api.ipify.org` 和 `checkip.amazonaws.com`）探测公网 IPv4，并部署到 `http://DETECTED_PUBLIC_IP:8787`：

```bash
cd /opt/cc-gateway-project/docker/license-issuer
./docker_install.sh
```

两个查询服务都成功时，结果必须一致；只有一个服务可用时，使用其结果并在输出中说明。两个服务均失败或结果不一致时，部署会在修改 `.env` 或创建／修改 secrets 之前停止；此时可显式指定能够从公网访问的地址：

```bash
./docker_install.sh --public-url http://203.0.113.10:8787
```

显式指定地址时，接受包含 IPv4／IPv6 和端口的 HTTP 地址，不接受域名或 HTTPS。目前 IPv6 仅支持通过此选项手动指定。安装脚本将 `ISSUER_ISSUER` 及宿主机发布端口设置为规范化后的地址，构建并启动 PostgreSQL 和签发服务，再进行本地就绪检查。请在云防火墙／安全组开放 TCP `8787`（或手动指定的端口）。本服务不使用 DNS 记录、Caddy 容器、证书或 HTTPS 入口。

脚本不会替换整个 `.env`，只更新签发服务地址、监听地址和宿主机端口设置，不会覆盖已有数据库密码或签名密钥。公网 IP 或端口改变后，需同步更新各 Gateway 的 `LICENSE_ISSUER` 和 `LICENSE_SERVER_URL`。由于 `ISSUER_ISSUER` 同时是 JWS 签名中的 `iss`，修改它后，先前签发的许可证需要重新激活／签发才能按新配置通过验证。`ISSUER_AUDIENCE` 必须与 `LICENSE_AUDIENCE` 一致。`license_signing_private_key` 只能保留在签发服务主机上；提供给 Gateway 的 PEM 公钥文件名为 `license_public_key`。

手动使用 Compose 启动（先在 `.env` 中设置探测到的公网 IP，并确保签发服务监听对外接口）：

```bash
docker compose --env-file .env up -d --build --wait
```

`docker_uninstall.sh` 默认停止服务并保留数据库卷及密钥文件。删除数据库必须显式执行 `docker_uninstall.sh --purge --yes`；该命令会删除 PostgreSQL 数据，但仍保留 secrets 目录。

检查服务就绪状态（包含真实 PostgreSQL 查询）：

```bash
curl -fsS http://127.0.0.1:8787/healthz
curl -fsS http://DETECTED_PUBLIC_IP:8787/public-key
```

只有 `/healthz` 和 `/public-key` 可以公开访问。激活、续期和授权状态接口均需要已创建的实例专属 Bearer 密钥。

数据库不可用时，`/healthz` 返回 HTTP 503，让 Docker 将签发服务标记为不健康，而不是在无法持久化许可证时仍报告就绪。

## 为客户实例创建凭证和激活码

先部署客户 Gateway，再从 `GET /api/admin/license/status` 读取其稳定实例 ID。该 ID 以 `license_instance_identity` 保存在 Gateway 的 PostgreSQL 数据库中，因此必须保留该数据库卷。不能使用容器 ID、IP 地址、主机名或新生成的 UUID 替代。

为该客户、确切实例 ID 和应用创建绑定的 API 凭证：

```bash
docker compose --env-file .env exec issuer node issuer.mjs provision-client \
  --customer-id CUSTOMER_ID \
  --instance-id INSTANCE_UUID \
  --application-id claude-gateway
```

命令只输出一次 `gwk_...` 格式的原始 API 密钥，数据库仅保存其 SHA-256 哈希。通过保密渠道传递密钥，并将其写入客户 Gateway 的 `SECRETS_DIR/license_api_key`。不得在多个客户实例之间复用同一密钥。

使用相同身份创建激活码：

```bash
docker compose --env-file .env exec issuer node issuer.mjs create-code \
  --customer-id CUSTOMER_ID \
  --instance-id INSTANCE_UUID \
  --application-id claude-gateway \
  --users 100 \
  --accounts 500 \
  --ttl-sec 86400 \
  --license-term-sec 31536000
```

`CUSTOMER_ID` 是发行方内部使用的客户标识。`INSTANCE_UUID` 必须与 Gateway 返回的实例 ID 完全一致。`users` 和 `accounts` 是可选的数量上限。`ttl-sec` 控制一次性激活码的可兑换时长；`license-term-sec` 确定固定授权截止时间。续期可以延长短期在线租约，但不能超过固定授权截止时间。命令只输出一次激活码及到期信息，应通过保密渠道提供给客户。

客户 Gateway 需要以下不包含秘密值的环境配置：

```dotenv
LICENSE_MODE=online
LICENSE_ISSUER=http://DETECTED_PUBLIC_IP:8787
LICENSE_AUDIENCE=claude-gateway
LICENSE_SERVER_URL=http://DETECTED_PUBLIC_IP:8787/v1/license
LICENSE_TIMEOUT_MS=8000
LICENSE_CLOCK_SKEW_SEC=60
```

将签发方 PEM 公钥写入 `SECRETS_DIR/license_public_key`，将实例专属 API 密钥写入 `SECRETS_DIR/license_api_key`，然后重建 Gateway 容器。不得交付签名私钥。在客户控制台的 **系统 → 授权状态** 中输入一次性激活码。签发服务会检查 API 凭证身份与激活码绑定身份是否一致；其他客户／实例／应用的激活码会被拒绝，且不会被消耗。

## 凭证和许可证管理

轮换客户的 API 凭证：

```bash
docker compose --env-file .env exec issuer node issuer.mjs rotate-client \
  --customer-id CUSTOMER_ID --instance-id INSTANCE_UUID --application-id claude-gateway
```

轮换会使旧密钥立即失效。更新 Gateway 的 `license_api_key` secret 后重建容器。如果只撤销客户端 API 凭证（保留已签发的许可证记录），执行：

```bash
docker compose --env-file .env exec issuer node issuer.mjs revoke-client \
  --customer-id CUSTOMER_ID --instance-id INSTANCE_UUID --application-id claude-gateway
```

撤销客户端凭证会使该 Gateway 无法续期或查询授权状态，这与撤销许可证本身不同。按许可证 ID 撤销许可证时，会同时撤销其尚未失效的续期令牌：

```bash
docker compose --env-file .env exec issuer node issuer.mjs revoke --license-id LICENSE_UUID
```

列出签发服务中的许可证信息（包含固定授权截止时间）：

```bash
docker compose --env-file .env exec issuer node issuer.mjs list
```

## 持久化与密钥管理

- `docker compose down` 停止服务并保留签发服务的 PostgreSQL 卷。
- 日常维护不要使用 `docker compose down -v`；它会删除客户记录、激活记录及撤销状态。
- 将 PostgreSQL 卷、`.env`、签名私钥和数据库密码备份到主机之外的加密存储中。
- 更换 RSA 密钥时，必须有计划地更新每个 Gateway 的验证公钥，否则已有签名许可证将无法通过验证。
- Gateway 丢失 PostgreSQL 数据并生成新实例 ID 后，需要针对新身份重新创建 API 凭证及激活码。
- 对于引入固定授权截止时间之前的签发服务数据库，首次升级表结构时，已有许可证会保守地使用当时的 `expires_at` 作为固定授权截止时间，不会自动获得更长的商业授权期限。旧表结构下尚未兑换的激活码也可能缺少必要的实例绑定，应重新签发。使用 `node issuer.mjs list` 核查；若客户合同允许更晚的截止时间，应重新签发相应许可证／激活码。
- 若客户控制源码、镜像、Docker daemon、宿主机 root 权限和数据库，就可以修改本地授权执行逻辑。更强的商业控制需要将核心功能的使用决策保留在发行方控制的远程基础设施上；本地授权并不是绝对防篡改的 DRM。
