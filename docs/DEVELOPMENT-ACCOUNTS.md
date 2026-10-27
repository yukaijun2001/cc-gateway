# 本地控制台测试账号

这些是**本地复刻项目的测试账号**，不是目标网站的真实账号，也不是逆向得到的密码。角色名称和分流来自目标站前端；本模块不新增控制台，不连接目标站，不修改目标账号。

## 账号列表

| 控制台 | 账号 | 初始密码 | 身份 | 密码登录接口 |
| --- | --- | --- | --- | --- |
| 管理员控制台 | `admin@local.test` | `LocalAdmin@2026` | `role=admin` | `POST /api/auth/admin-login` |
| 供应商管理员控制台 | `vendor-admin@local.test` | `LocalVendorAdmin@2026` | `role=vendor, vendor_role=admin` | `POST /api/auth/admin-login` |
| 供应商控制台 | `vendor@local.test` | `LocalVendor@2026` | `role=vendor, vendor_role=standard` | `POST /api/auth/admin-login` |
| 账号观察员控制台 | `viewer@local.test` | `LocalViewer@2026` | `role=account_viewer` | `POST /api/auth/login` |
| 用户控制台 | `user@local.test` | `LocalUser@2026` | `role=user` | `POST /api/auth/login` |

- 前三个角色使用后台登录入口 `/admin-login`。管理员初始路径 `/admin`；两种供应商初始路径 `/admin/accounts`。
- 观察员、用户走 `/auth` 的用户登录流程。目标站 `GET /api/auth/methods` 实测返回 `{"methods":["magic_code"]}`，`start.sh` 默认与之一致：只开邮箱验证码，`/auth` 只有一个邮箱输入框、没有方式切换条。本地没有邮件投递，验证码会写入 `src/.data/server.log`（`[dev-auth] verification code for ...`），用它完成 `/api/auth/verify-code`。
- 需要表里的本地密码凭据时，显式覆盖：`LOCAL_AUTH_METHODS=magic_code,password_login ./start.sh`。此时 `/auth` 才会出现「验证码 / 密码登录」两个标签，这是本地测试开关，不是目标站行为。
- 观察员的导航是用户菜单加“观察 / 账号池”，不是又一套管理端；可观察的账号池路径为 `/admin/accounts`。
- `vendor@local.test` 的 `parent_vendor_id` 指向 `vendor-admin@local.test`；本地供应商管理列表能找到这个直属子账号。
- 身份与路径的源证据位于 `/Users/yukaijun/claude-gateway/artifacts/target-console-audit-20261023-192520/focused/navigation-and-roles.js` 及 `route-guards.js`。其他角色的真实目标账号、后端权限和所有业务效果没有因本地测试账号存在而被证明。

## 初始化

从 `/Users/yukaijun/claude-gateway/project/src` 执行：

```bash
ENABLE_DEVELOPMENT_ACCOUNTS=true node backend/seed-development-accounts.mjs
```

默认使用服务器相同的 JSON 路径 `/Users/yukaijun/claude-gateway/project/src/.data/state.json`。显式指定其他本地数据文件：

```bash
ENABLE_DEVELOPMENT_ACCOUNTS=true node backend/seed-development-accounts.mjs \
  --data-file /Users/yukaijun/claude-gateway/project/src/.data/state.json \
  --json
```

`DATA_FILE` 同样生效。若配置了 `STORAGE_BACKEND` / `PERSISTENCE_BACKEND`，CLI 使用服务器的同一个存储适配器；不会偷偷把 PostgreSQL 状态初始化成另一份 JSON。

直接运行 CLI 默认不开启初始化；项目根目录的 `start.sh` 为本地开发默认启用，可通过 `ENABLE_DEVELOPMENT_ACCOUNTS=false` 关闭。`NODE_ENV=production` 时，即使设置了 `ENABLE_DEVELOPMENT_ACCOUNTS=true`，仍不会初始化；还需单独显式设置 `ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION=true`。CLI 未开启时，不创建目录、数据文件或数据库连接。

## 持久化和重复执行规则

1. 密码使用现有 `hashPassword()`，以带随机 salt 的 scrypt 哈希存储。不持久化明文密码；CLI 和初始化返回值不输出密码或哈希。
2. 登录身份保存在 `users`。当前供应商 HTTP 接口另用 `vendors` 读模型，所以两种供应商同时写入两处，保持相同 ID、父级、初始哈希；不是创建重复登录账号。
3. 五个账号使用独立的 `local_test_*` ID 和 `development_account_profile` 标记，与目标快照账号分开。
4. 用户名和邮箱冲突按大小写不敏感且跨字段检查。遇到已占用标识或 ID，跳过该测试账号；**不改真实账号、不借用其 ID、不重置其密码、不升级其角色**。CLI 遇冲突或父级依赖失败，以退出码 `2` 结束。
5. 重复运行保留已有测试账号的密码、角色、状态、用户名和权限。若它们已被手动修改，返回 `password_matches` / `role_matches` 等核验字段；不会强行“修复”成初始值。所以表中的密码只保证对新建且未改密的测试账号有效。
6. 供应商管理员创建失败、身份变化或停用时，不创建挂到错误父级的普通供应商。缺失的供应商读模型可从仍正确的本地登录身份补建；反过来，只有供应商读模型而没有登录身份时，不自动恢复被删掉的登录账号和初始密码。
7. ID 检查、唯一性检查和写入处于现有 `store.transact()` 中；并发初始化不会重复创建。

## 启动时的集成接口

模块 `/Users/yukaijun/claude-gateway/project/src/backend/development-accounts.mjs` 不会因导入而写数据。服务器已在建立 `store`、完成 `backend.init()` 和本地目录种子后集成以下调用；`start.sh` 传入显式启用配置：

```js
import { initializeDevelopmentAccounts } from "./backend/development-accounts.mjs";

const developmentAccounts = await initializeDevelopmentAccounts(store, { env: process.env });
```

返回结构包括：

- `enabled`、`reason`；
- `created`、`existing`、`conflicts`、`blocked`、`vendor_projections_created`；
- `accounts`：每个角色的 `status`、预期身份、登录接口类别、实际角色核验和冲突信息，不含密码及哈希。

现有 `BackendService.init()` 的 `OFFLINE_*` 兼容初始化与本模块不同：开发模式下可能同步既有账号的密码和角色。不要让 `OFFLINE_ADMIN_*` / `OFFLINE_USER_*` 指向这些测试标识，否则旧初始化逻辑仍可能在本模块调用前覆盖账号。本 CLI 特意不调用该兼容初始化。

## 密码 API 核验

```bash
curl -sS -c /tmp/local-console-admin.cookies \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"admin@local.test","password":"LocalAdmin@2026"}' \
  http://127.0.0.1:3000/api/auth/admin-login

curl -sS -c /tmp/local-console-viewer.cookies \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"viewer@local.test","password":"LocalViewer@2026"}' \
  http://127.0.0.1:3000/api/auth/login

curl -sS -b /tmp/local-console-viewer.cookies \
  http://127.0.0.1:3000/api/auth/me
```

这验证的是本地登录 API，不是通过 `curl` 自动把登录状态写到浏览器。

## 回归测试

```bash
cd /Users/yukaijun/claude-gateway/project/src
node tests/backend/development-accounts.test.mjs
```

测试使用独立临时数据并在结束时清理，覆盖显式启用、生产隔离、五种角色、密码哈希、父子关系、重复执行、登录类别、身份冲突、保留改密改角色、读模型恢复、并发初始化及 CLI。
