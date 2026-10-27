# 本地后端控制台角色与 ACL 审计

> 本文下方的初次探测表和“发现与主代理建议”保留修复前状态。当前结果以本节、`local-backend-20261023-final.log` 和 `local-api-contract-20261023-final.log` 为准，不能把历史 401/404 继续解释成当前行为。

## 修复后结果（2026-10-23）

- 供应商创建、改密、角色与状态更新已同步认证身份和读模型。admin、vendor admin 创建的标准供应商都能登录（200）；父子权限与会话撤销专项通过。
- 权限型观察员 `role=user, permissions=["account_pool_view"]` 对账号池、分组 GET 均为 200，写接口拒绝；没有授予管理员写权限。
- 所有身份的公开 `/plans` 和个人 `/me/billing` 均为 200；管理员的套餐、活动、定价及计费失败接口恢复，其他身份对管理员计费接口均为 403。
- 新增表达式预览按目标表单示例输出 `cost=0.21`，tier 示例输出 `standard`。`billingFailures` 集合真实持久化，但网关尚未生成结算失败记录。
- vendor admin 的 `/admin/users` 拒绝体已对齐实测目标的 `{"error":"Admin access required"}`。
- 异步 `/admin/vendor-usage/queries` 对 vendor 的 HTTP 403 暂保留；目标对应身份是否允许调用仍须结合页面分支与接口实测确认。
- 完整后端回归退出 0；263 行本地 API 清单为 262 状态通过、1 个已知禁用负例、0 失败，字段/状态检查 33/33。全部测试均使用本地临时数据，不能推出未登录目标角色的运行行为。

另外，以下初始“证据边界”中 pretty 文件的摘要需按原件与排版件区分：原件 SHA-256 为 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`；pretty SHA-256 为 `8b44a6d43b1ef0da8846e571989d74501854e7d156cc06b335c846135fec48a0`。角色命名与菜单来自目标源码，后端修复是基于可见合同的本地重建。

## 初次审计记录（修复前）

日期：2026-10-23  
范围：对照目标前端静态角色/调用证据与已记录的目标运行时接口结果，启动本地后端的独立临时 `DATA_FILE`，检查 `admin`、`vendor/admin`、`vendor/standard`、`account_viewer`、`user` 的登录和关键接口状态。没有请求目标写接口，没有修改 server/backend 实现。

## 证据边界

- 当前目标前端来源为 `project/mirror/_pretty/index-CSkK2mlg.js`，SHA-256 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`。`fy`（14090-14093）允许 `admin`、`account_viewer`、`vendor` 或含 `account_pool_view` 权限的用户进入观察型账号池路由；`tK/rK`（14262-14274）分别定义管理员、供应商管理员、供应商、账号观察员与普通用户导航/名称。
- `pA`（14106-14135）含普通用户“套餐”“账单”页面；`Q9`（14137-14223）含管理员“套餐与价格”“推广活动”以及管理、监测和系统页面。静态调用只能证明目标客户端发出这些请求，不能证明目标服务器对每种身份都返回成功。
- 目标运行时记录 `artifacts/target-console-audit-20261023-192520/api-role-evidence.json` 只核验了供应商管理员会话：`POST /api/auth/admin-login`、`GET /api/auth/me`、`GET /api/admin/vendors` 均 200，后者返回 22 条 `vendor_role=standard` 子账号；`GET /api/admin/users` 为 403 `Admin access required`。没有目标 admin、standard、account_viewer 或普通 user 凭据/会话的运行时证据。
- `project/docs/backend-api-inventory.md` 将大部分界面调用列为 inferred/unknown；`/plans`、`/me/billing`、`/subscription/*`、`/admin/plans`、`/admin/campaigns`、`/admin/invoices/model-pricing` 有目标客户端调用点及 2xx 期望，但并非目标服务器状态的观测结果。

## 本地五身份 HTTP 结果

所有身份由审计脚本临时写入随机目录中的 JSON store，密码为测试专用 `Audit-Only-Password-2026`。admin/vendor/viewer 使用 `POST /api/auth/admin-login`，user 使用 `POST /api/auth/login`。脚本结束时终止服务器并删除临时目录；这些不是目标账号，也不是可继续使用的项目账号。

| 身份 | 登录/`/auth/me` | GET 账号池 | GET 子账号 `/admin/vendors` | GET 用户 `/admin/users` | GET 分组 | GET 总览/指标 | GET vendor 用量 | 套餐/账单/发票 API | POST vendor 查询任务 | POST 建分组/伪装模板 | POST 新供应商 | POST 套餐/活动 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| admin | 200/200 | 200 | 200 | 200 | 200 | 200/200 | 200 | 404 | 202 | 201/201 | 201，创建后登录 401 | 404/404 |
| vendor admin | 200/200 | 200 | 200 | 403 | 200 | 403/403 | 200 | 404 | 403 | 403/403 | 201，创建后登录 401 | 404/404 |
| vendor standard | 200/200 | 200 | 403 | 403 | 200 | 403/403 | 200 | 404 | 403 | 403/403 | 403 | 404/404 |
| account_viewer | 200/200 | 200 | 403 | 403 | 200 | 403/403 | 403 | 404 | 403 | 403/403 | 403 | 404/404 |
| user | 200/200 | 403 | 403 | 403 | 403 | 403/403 | 403 | 404 | 403 | 403/403 | 403 | 404/404 |

补充：每个身份 `GET /api/me/usage`、`GET /api/me/logs`、`GET /api/auth/features` 都为 200。`account_viewer` 使用 `role=user` + `permissions=["account_pool_view"]` 登录，客户端静态逻辑会显示账号观察员导航，但本地服务端 `GET /api/admin/oauth-accounts` 与 `/api/admin/groups` 都为 403（见下方）。

## 发现与主代理建议

### P1：供应商创建记录没有进入认证查询集合

本地 `POST /api/admin/vendors` 在 `project/src/backend/extended-api.mjs:649` 将新记录写入 `vendors` collection；登录实现 `project/src/backend/service.mjs:346-355` 只在 `users` collection 查找身份。本轮 HTTP 测试确认 admin/vendor admin 的创建接口返回 201，但创建返回的 username/password 随后登录是 401。既有 service 层 `createVendor` 在 `project/src/backend/service.mjs:969-982` 则写入 `users`，说明两条创建路径也没有共用身份持久化规则。

建议主代理修复 `extended-api.mjs:649` 的新建供应商路径，使新增身份同步落在认证使用的 `users` 数据模型/服务，并保持 `vendors` 查询投影所需字段一致；补测试“以供应商管理员创建标准子账号 → admin-login 成功 → `/auth/me` 的 role/vendor_role/parent_vendor_id 正确”。不能只修改登录查询去兼容含密码哈希的重复 `vendors` 行，否则身份冲突与权限更新可能出现两套真值。

### P1：`account_pool_view` 导航授权与本地 API 授权不一致

目标静态 bundle `fy` 明确以 `permissions.includes("account_pool_view")` 纳入观察员路由分支（`index-CSkK2mlg.js:14090-14093`）。本地 `server.mjs:166-170` 的 `canAdmin` 只接受 `admin`、`vendor`、`account_viewer` 三个 role，没有权限位；实际测试中 `role=user` + `account_pool_view` 的两个只读目标端点返回 403，而目标前端会将此身份导向观察员 UI。

建议主代理确定并实现目标 API 的只读权限面：至少对 UI 导航所需读取接口做独立 ACL（账号池只读、分组只读及其它观察员所需端点），拒绝所有写入；并为纯 permission observer 补 GET/POST ACL 用例。目标后端尚无此身份运行时记录，因此应将其标为“前后端/静态策略冲突待目标运行时确认”，不要无证据地扩大其写权限或全 admin 权限。

### P1：供应商管理员能看“用量统计”但异步查询端点被拒绝

目标导航中 vendor admin 和 standard vendor 都含 `/admin/vendor-usage`（`index-CSkK2mlg.js:14225-14245`），本地同步读 `GET /api/admin/vendor-usage` 对两者为 200；但本地 `new-build-api.mjs:239-242` 对所有 `role=vendor` 的 `POST /api/admin/vendor-usage/queries` 返回 403。本地 `vendor-usage-queries.mjs` 已有 parent/direct-child scope 实现，本次 HTTP 结果仍显示该逻辑被上游 guard 屏蔽。

目标库存仅证明该查询接口存在静态调用（inventory ids 259-261，推测为 200），未证明供应商会话成功调用它。主代理应确认该调用所属的目标页面/角色与真实目标接口状态；若供应商统计页确实依赖它，修正 `new-build-api.mjs:241` 的角色 guard，并补 vendor admin 仅能查询自己及直属子账号、standard vendor 仅能查询自身、禁止跨 vendor 读取的测试。不要以当前静态证据宣称目标服务器一定允许 vendor 查询。

### P1：本地全局禁用目标 bundle 已实现的用户和管理员计费路由

目标客户端显式包含 `/plans`、`/billing`、`/subscription/*`、`/admin/plans`、`/admin/campaigns`、`/admin/invoices/model-pricing` 页面/调用（静态坐标见 14125-14134、14173-14181；调用契约见 API inventory）。本地 `product-scope.mjs:14-20` 将这些路径全部判作禁用，`server.mjs:736` 在认证和业务路由前统一返回 404 `feature_disabled`；service 层也显式禁用 plan/subscription/billing (`service.mjs:833-845`)。本地五类身份对 `/api/plans`、`/api/admin/plans`、`/api/me/billing`、`/api/admin/invoices/model-pricing` 均为 404；admin 对 `/api/admin/campaigns` POST 也为 404。

这与“完整复刻当前目标 bundle 的所有可见控制台功能”有明确范围冲突，但是否应实现这些业务需产品范围决策。目标接口运行时状态未验证，不应把 inventory 的 inferred 2xx 写成实测成功。若按完整复刻目标走，主代理需从 `product-scope.mjs`、`server.mjs` 和 `service.mjs` 恢复所需路由/ACL，而不是只移除前置禁用后让入口返回空/假数据。

### P2：目标 vendor admin 观察到的 `/admin/users` denial 本地契约不同

目标供应商管理员实测 `GET /api/admin/users` 为 403 `Admin access required`。本地相同角色返回 403，但 JSON 的 error 为 `forbidden`、message 为 `Platform administrator role required`（HTTP 状态一致，错误体不一致）。若逐字兼容目标 API，建议主代理统一该权限错误 DTO，并加入目标已验证的角色/端点契约用例。

## 运行方式

```sh
cd /Users/yukaijun/claude-gateway/project/src
node tests/backend/all-console-acl-audit.test.mjs
```

审计测试会在临时目录构造上述五类身份，启动本地 HTTP server，对 `GET` 与 `POST` 路由进行状态码探测并清理数据文件。它不访问目标站、不创建目标账号、不写入项目默认 `src/.data`。
