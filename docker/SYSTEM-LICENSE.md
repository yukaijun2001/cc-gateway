# 系统运行信息与授权配置

## 运行信息的来源

平台管理员的 `GET /api/admin/system/info` 由同一个 `getSystemInfo()` 提供，server 与
monitoring 路由不会再各自返回 `offline` / `rebuild` 的占位信息。

| 字段 | 来源与含义 |
| --- | --- |
| `deployment` | Compose 显式为 `docker`；未显式配置时按容器标记判断 `container`，否则 `native` |
| `version` | 运行目录的真实 `package.json` 版本，不是目标网站版本 |
| `commit` | 构建时传入的完整 Git SHA，或明确配置的 `APP_COMMIT`；无 Git 历史时为 `null` |
| `builtAt` | 构建步骤写入镜像 `build-info.json` 的实际 UTC 时间；native 无文件时为 `null` |
| `deployedAt` | 安装脚本成功构建后、应用 Compose 前记录的 `APP_DEPLOYED_AT`；表示应用部署尝试时间，不代替健康成功时间 |
| `startedAt` | 当前 Node 进程的 `performance.timeOrigin`，重启时变化 |
| `nodeVersion` / `uptimeSec` | 当前 Node 版本与进程 uptime 秒数 |
| `platform` / `arch` | 当前进程的系统和 CPU 架构；在 macOS Colima 中为 Linux VM 的值 |

已有 env 的业务配置保持不变；一键部署仅会更新 `APP_DEPLOYED_AT` 这个运行元数据键。
直接运行 Compose 不会替调用者生成时间，也不会用启动时间冒充部署时间。已有 Git 工作区
传入 HEAD，归档源码没有 revision 时保留空值，不能填写随机 commit。`builtAt` 随镜像构建
产物保留：Docker 命中未变化的构建缓存时继续表示该产物原来的构建时间。

系统页 workers 配置不代表产生了对应数量的 worker 进程。账号独立运行时使用单独的
account-runtime-controller，不能通过系统信息字段判断它是否已启动。当前 runtime
metadata 仅报告能直接测量或有明确构建记录的事实。

## 云服务器授权准备

统一部署会在同一 Compose 项目中运行隔离的 Docker License Issuer；客户 Gateway 镜像不包含 issuer 私钥或可签发授权
的能力，但部署该 Compose 的主机仍然持有 Issuer 私钥和签发数据库。这个模式用于单机/单客户
开箱部署：安装器先启动 Issuer，再自动为 Gateway 的持久实例创建绑定凭证和一次性激活码并
完成在线激活。若要让发行方独立控制签发根，应改用 `docker/license-issuer/` 的独立部署，
不要把发行方私钥放入客户 Gateway 主机。Docker 客户部署在 `NODE_ENV=production` 时强制在线
授权与业务门禁。未激活时，平台管理员登录和授权恢复入口仍可用，受保护业务 API 返回 HTTP
**402**。生产环境不允许通过 `LICENSE_ENFORCEMENT_ENABLED=false` 关闭门禁，也不允许导入离线 JWS。

### 外部签发模式的生产信任根

本节适用于发行方独立托管 Issuer 的生产部署。客户 Gateway 的 PEM 验证公钥、issuer、
audience、在线服务 URL、API key、超时及时间容差均由部署方通过环境变量和 Docker secrets
提供，不由客户管理控制台设置。Compose 使用 `LICENSE_PUBLIC_KEY_FILE` /
`LICENSE_API_KEY_FILE` 读取 `license_public_key` 和 `license_api_key`。根目录一键安装的
统一模式会从本地 bundled Issuer 自动生成这些材料；独立模式安装脚本只创建缺失的空 secret
文件，不会凭空产生发行方配置。
在两种生产模式中：

- `GET /api/admin/license/config` 返回 `source: "environment"`、`locked: true` 的有效
  信任根视图；尝试通过 `PUT`/`PATCH` 更新必须返回 `403 license_config_locked`。
- 通用 settings API 也不能修改信任根。PostgreSQL 里遗留的
  `monitoring_license_config` 在生产模式不覆盖 env/secrets。
- **独立签发模式：**必须把发行方提供的真实值写入客户 Gateway 的 `.env` 和同一
  `SECRETS_DIR` 下 secret 文件后，重建 Gateway 容器使其重新读取配置。不要将 API key 放在
  命令参数、shell history 或日志中。**统一一键部署模式：**安装器会从同一 Compose 中的 issuer
  自动导出验证公钥并生成实例凭证，无需人工复制这些值；自动激活仍需能以平台管理员账号登录。
- `license_public_key` 是 issuer 的 PEM **验证公钥**。`license_api_key` 是 Gateway 调用
  issuer 激活、续期及状态接口使用的 Bearer 凭证，必须按 customer、Gateway 持久 instance ID
  和 application 单独创建，禁止多个客户实例共享。统一部署由安装器在本地 issuer 中创建；
  独立签发模式由发行方人工创建。
- 发行方的 `license_signing_private_key` 只能保存在 issuer；绝不交付到客户机器、容器、
  数据库、镜像或源码。

环境配置示例：

```dotenv
LICENSE_MODE=online
LICENSE_ISSUER=http://203.0.113.10:8787
LICENSE_AUDIENCE=claude-gateway
LICENSE_SERVER_URL=http://203.0.113.10:8787/v1/license
LICENSE_TIMEOUT_MS=8000
LICENSE_CLOCK_SKEW_SEC=60
```

`LICENSE_ISSUER` 和 `LICENSE_AUDIENCE` 必须分别与发行方 JWS 的 `iss`、`aud` 完全一致。
`LICENSE_AUDIENCE` 默认 `claude-gateway`。时间容差默认 60 秒、最大 300 秒；保持服务器
时钟同步。超时单位为毫秒。客户的配置接口保留作为开发/测试能力，不适用于锁定信任根的
生产部署。

### 先读取持久 instanceId，再申请激活码（独立签发模式）

在 Gateway 初始化完成后，以平台管理员登录，读取 `GET /api/admin/license/status` 的
`instanceId`。该 ID 首次写入 Gateway PostgreSQL 的 `license_instance_identity` setting，
不是 Docker 容器 ID。保留同一 PostgreSQL volume 即保持绑定；改用全新数据库时会生成新 ID，
应先向发行方为新 ID 重新 provision 实例凭证并申请新激活码。

在独立签发模式中，发行方在其 issuer Compose 目录先创建该实例专属的 API 凭证：

```bash
docker compose --env-file .env exec issuer node issuer.mjs provision-client \\
  --customer-id CUSTOMER_ID --instance-id INSTANCE_ID \\
  --application-id claude-gateway
```

命令只输出一次原始 `gwk_...` 值，数据库只保存 SHA-256 哈希。将它经受控渠道写入该 Gateway
的 `SECRETS_DIR/license_api_key`。这个凭证只可操作相同 customer、instance 和 application
的授权，不可跨客户共享。

然后为完全相同的身份创建一次性码：

```bash
docker compose --env-file .env exec issuer node issuer.mjs create-code \\
  --customer-id CUSTOMER_ID --instance-id INSTANCE_ID \\
  --application-id claude-gateway --users 100 --accounts 500
```

将 `INSTANCE_ID` 替换为网关刚才读到的确切 UUID，并与 provision 命令保持一致。
`--customer-id` 是发行方内部客户标识，不是 Gateway 用户账号；当前 Gateway 应用 ID 为
`claude-gateway`。`--users` 和
`--accounts` 是限制的上限；省略相应额度表示不设该额度
上限。`--ttl-sec` 设置激活码有效时间，`--license-term-sec` 设置固定授权截止时间，续期
不能超过该期限。命令只输出一次性激活码，激活码只能使用一次。发行方通过保密渠道给客户激活码。

完成 env/secrets 配置并重建 Gateway 后，由平台管理员在 **系统 → 授权状态** 输入激活码。
Gateway 会检查签名、公钥、issuer、audience、应用和实例绑定，然后通过 issuer 状态接口确认
许可证仍处于 active。以上任一检查失败都不会激活成功。生产信任根不能在页面修改；变更
issuer、公钥或 API key 需要经发行方/部署运维正式发布并重建容器。

统一一键部署不需要执行上述两条 `provision-client` / `create-code` 命令：
`docker_install.sh` 会在 Issuer 健康、Gateway 已生成实例 ID 后自动执行等价流程，并在同一
次运行中完成在线激活。重复运行会复用已有 API 凭证和有效许可证；只有缺失或未激活时才
会继续执行初始化。若自动激活因管理员已改密而失败，应设置当前的
`ISSUER_BOOTSTRAP_ADMIN_ID` / `ISSUER_BOOTSTRAP_ADMIN_PASSWORD` 后重跑；交互终端也会提示重新输入。开启 Authenticator 时，在容器就绪后的提示中输入当前六位码，后续授权与验收复用此次会话。首次绑定仍需在网页完成。已有激活站点仅更新 Gateway/Web 时，可用 `./docker_deploy.sh --branch baota --app-only`，不进入授权初始化。不要删除数据库卷。

## 离线导入（仅开发/测试）

非生产开发/测试运行可提交签发方实际提供的 compact JWS 字符串，对应：

```text
POST /api/admin/license/offline
{"license_code":"SIGNED_LICENSE_FROM_ISSUER"}
```

后端验证签名算法/公钥类型、签名、issuer、audience、数值日期、nbf、exp 后才保存。
允许 RSA/PSS、对应曲线 ECDSA、EdDSA 等实际支持算法，拒绝 `none`、未支持的 critical
header、密钥算法错配及无效签名。系统页展示的是重新验签后的状态与数据库实际用户/账号
数量，不相信持久化的 `ok:true` 或手写 claims。导入失败不覆盖已有有效授权。

Docker 客户生产部署拒绝离线导入并返回 `license_online_required`。开发模式的离线“刷新”
重新校验已保存签名，不联系远端服务。

## 在线激活与续期协议

生产部署预先由发行方/部署运维将真实授权服务 URL 和 API key 配置到 Gateway
环境/secret，平台管理员再提交激活码。成功激活自动记录 online 模式。URL 必须不含内嵌
凭证、查询参数和 fragment；认证使用独立 API key。项目内 issuer 始终要求 Bearer API key。
当前 adapter 对 **配置的精确 URL** 发起 POST，不自动拼接 `/activate` / `/refresh`：

```text
首次：{"authorization_code":"ISSUER_AUTHORIZATION_CODE"}
续期：{"refresh_token":"ISSUER_REFRESH_TOKEN"}
Content-Type: application/json
Authorization: Bearer <license_api_key>
```

返回必须包含签名字符串 `license`（兼容 `signed_license`、`token`、`jwt`），可包含
`refresh_token`。签名仍需通过同一验证公钥校验，单纯返回 `{"ok":true}` 不会激活成功。
签发方服务若使用其他 endpoint/请求/认证协议，需要实际 adapter 对接，不能声称任意授权
服务地址都自动兼容。

在线续期凭据用项目已有 OAuth 加密密钥封存到 PostgreSQL；不返回前端原值，也不经通用
settings 接口泄漏。请同时备份数据库与原加密密钥。授权服务未返回 refresh token 时会
明确提示无法续期，需要重新激活；网络/认证/超时失败保留已保存授权，并记录续期错误。

成功激活后，签名许可证、模式和续期凭据封存在 Gateway PostgreSQL；续期凭据与签发服务
地址绑定，服务地址更改后必须重新发行/激活，不能把旧 refresh token 发送到新地址。

## Docker 升级、迁移与重建

- 保留同一 Compose project name、PostgreSQL 数据卷及 `SECRETS_DIR`，升级可重新执行
  项目根目录 `./docker_install.sh --env-file /etc/claude-gateway/production.env --skip-verify`。
  `--skip-verify` 只跳过使用内置账号的验收，仍检查部署健康；首次部署或账号未改可不加。
- 必须备份数据库、原 `oauth_token_encryption_key`、`.env` 和信任根 secrets。生产信任根在
  应用控制台锁定，恢复或轮换需通过部署环境和密钥管理流程变更，再重建 Gateway。
  仅复制数据库后生成新加密密钥会导致续期凭据无法解密；应恢复原密钥，或经发行方轮换
  API key 并重新激活。
- 不执行 `down -v` 或卸载脚本的 `--purge --yes`；它们删除持久化数据，不能期待授权保留。
- `src/.data/` 不是 Docker 部署的数据源，无需把本地开发状态复制进镜像。Docker 验收
  必须使用实际构建镜像、容器网络和 PostgreSQL，不能用本地 JSON 测试代替。

```mermaid
flowchart LR
  UI[平台管理员授权状态与激活] --> API[专用鉴权与校验接口]
  API --> PG[(PostgreSQL 持久卷)]
  SECRET[保留原部署加密密钥] --> API
  PG --> VERIFY[每次读取重新验签]
  VERIFY --> STATUS[真实授权状态]
  ENV[发行方设置 env 与 secrets] --> API
  API --> ISSUER[同 Compose 的隔离 License Issuer / 独立托管 Issuer]
  ISSUER --> VERIFY
  RECREATE[Gateway 容器重建] --> ENV
  RECREATE --> PG
```

## 验收和能力边界

真实部署至少检查：生产信任根只读、未配置时受保护 API 402、在线激活/刷新/重新读取、
Gateway/数据库重启后绑定仍有效、错误/过期/撤销/实例不匹配/issuer 不可达时拒绝、低权限
被拒绝、超额用户/账号创建被阻止、失败时旧状态保留、前端/日志无秘密。测试中临时签名
只验证代码路径，不是客户的生产授权。

授权状态 DTO 会同时返回服务端强制状态：

```json
{
  "enforcement": "enforced",
  "access": { "allowed": true, "blocked": false, "reason": "active" }
}
```

有效授权返回 `enforcement: "enforced"` 和 `access.allowed: true`。无授权、签名无效、过期、
撤销、应用/实例不匹配或在线状态接口不可达时，受保护业务 API 返回 HTTP **402**；系统授权
状态读取和激活/续期恢复路径保持可访问。生产授权配置 GET 只读，PUT/PATCH 为 **403**。
独立签发模式下，本项目授权签发服务按发行方部署的 HTTP IP:PORT 访问，示例 `http://203.0.113.10:8787`。发行方
服务器需开放对应 TCP 端口；Gateway 的 `LICENSE_ISSUER` 与 `LICENSE_SERVER_URL` 必须指向该地址，
且 issuer 值与 JWS 的 `iss` 完全相同。若改 IP 或端口，需同步修改 Gateway 配置并重建容器。
该 HTTP 连接不加密传输中的 Bearer API 凭证；应在云防火墙/安全组限制该 TCP 端口只允许客户
Gateway 的出口 IP 访问，并使用可信网络路径。

在线许可证的用户/账号额度会阻止超限创建；已有数据超限时，管理访问仍保留以便清理，DTO
会显示 `limit_exceeded`，这不表示新增配额或推理放行。`/api/admin/license/status` 返回
服务端计算的 `access.allowed`、`blocked`、`reason` 和当前计数。不要以 status 请求 HTTP 200、
配置保存成功或 UI 可打开当作授权有效。

在线授权服务除激活/续期接口外，还应提供配置 URL 的 `/status` 同级接口。例如配置地址为
`http://203.0.113.10:8787/v1/license` 时，状态接口为
`http://203.0.113.10:8787/v1/license/status`，请求如下：

```http
POST /v1/license/status
Authorization: Bearer <license_api_key>
Content-Type: application/json

{"jti":"LICENSE_JTI"}
```

响应必须是严格对象：

```json
{
  "active": true,
  "status": "active",
  "expires_at": "2027-01-01T00:00:00Z",
  "license_id": "00000000-0000-4000-8000-000000000000"
}
```

允许的 `status` 为 `active`、`revoked`、`expired`、`not_found`。Gateway 对在线状态最多
缓存 10 秒；状态服务请求失败按 fail-closed 处理，不继续放行受保护业务。离线许可证没有
远程撤销通道，只能通过 `exp` 到期或轮换验证公钥使其失效。

签发方实际服务、签名公钥和授权材料缺失时，生产验收仍必须标记阻塞；本地 fixture 测试不
等同于生产授权。

部署后按 [部署验收说明](ACCEPTANCE.md) 核对真实容器运行信息，并在已备份的独立
验收实例上完成在线激活、续期、容器重建、数据库重启与异常许可证拒绝检查。记录实际
结果；不要在客户生产数据库上模拟密钥丢失、删除数据卷或替换现有授权。

### 防篡改边界

此设计能证明许可证由发行方签名、绑定某个 Gateway 持久实例、按发行方状态撤销，并由本
项目当前实现的服务端门禁检查。若把可运行源码/镜像、容器 root 权限、宿主机 root 或数据库
完全交给客户，客户能够修改应用、运行环境或状态数据，因此不能承诺应用内授权机制对客户
所有者绝对不可绕过。需要更强商业限制时，必须把关键计算和权益判定留在发行方控制的远端
服务，或采用客户无法控制的可信执行/托管形态；不能靠藏私钥或把页面隐藏来提供不可破解
保证。

验收结果应以当前部署环境的实际操作记录为准。没有在云主机或生产签发服务执行时，
不得声称已完成相应环境的验收。
