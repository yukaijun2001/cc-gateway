# Claude Gateway 整站复刻记录

> 项目根目录运行本文中的命令；当前重建源码位于 `src/`。

> 目标：`http://47.252.8.139:38080/` 的私有 L3 客户端源码化研究。website-rebuild skill v0.3.23，文件 SHA-256 前缀 `4c99deef5caf`。服务端源代码不在客户端下载物中，离线合同不等于服务端实现。

> 当前状态以文末 M4（2026-10-23）和 `docs/reports/all-consoles-20261023/readme.md` 为准。前面的 2026-10-09/22 章节保留当时口径；108 路径、计费刻意裁剪和进程内会话等描述已被后续工作取代。

## §0 不变量

1. `mirror/` 原始字节只读；任何响应改写和本地化只在 `src/` 中实施。
2. 源站 bundle/CSS 是客户端行为的裁判；改变先指向 pretty 行号。
3. 原站有的保留，缺失的服务端行为不编造；怪癖登记后照抄。
4. 明知偏差全登记于 §6；视觉、交互不凭观感修。
5. 每个阶段独立验收字节、token、运行时与浏览器状态。
6. 文档与代码同步，不能以 UI 像素代替源证据。

## §1 范围与证据

- GET `/` 两次 772 B，sha256 相同，无跳转。SPA shell 加一个 JS chunk、一个 CSS chunk；客户端持有全部显式路由和 UI 行为，属于 A 类客户端。动态 API 服务端为未下发边界。
- 镜像账本 `mirror/mirror-manifest.json`、`mirror/inventory.tsv`、`mirror/netcapture.tsv`；Chrome 真浏览器补抓 Google Fonts CSS 与 14 个 WOFF2。`mirror/404.html` 是 fallback，非源站 404 内容。
- Pretty 坐标 `mirror/_pretty/index-BWX3RG5e.js`，86,277 行；chunk 账本 `docs/bundle-census.json` 与 `docs/chunk-graph.md`。没有真实 sourcemap。
- 已获用户授权登录 `/admin-login`；登录实测 `wt000` 是 vendor-standard，不是完整管理员。只读 API fixture 必须按该权限工作，绝不采集不可达页面或执行远程写请求。

## §2 技术证据

| 项 | 版本/结论 | 证据 |
|---|---|---|
| React | 19.2.4 | pretty L450、L869、L9570–9581 |
| React Router | 7.14.0 | pretty L9624–9632 |
| Tailwind CSS | 4.2.2 | `mirror/assets/index-B0E1P3uA.css` 首行 |
| Vite | 打包形态推断，**版本未知** | HTML module script，单 scope-hoisted chunk；无源码配置 |
| API wrapper | 相对 `/api`，Bearer 与 cookie、401 refresh | pretty L11440–11555 |

## §3 门禁队列

| 门 | 验收 | 当前结果 |
|---|---|---|
| M0 镜像真实性与闭包 | manifest、魔数、资源无洞 | 待本轮最终重跑 |
| M0.5 离线浏览器 | 公开页与授权页 CLEAN、零外联 | 待浏览器回报 |
| M1 逆向坐标 | pretty、route/API 表、engine-notes | 已完成，仍须独立复核 |
| M2 原始切片 | 60 片逐字节重拼 JS | PASS，live original SHA 相同 |
| M2 美化切片 | 280 片逐字节重拼 pretty；原/pretty token 相同 | PASS，724,771 token；仍须 src 自包含门 |
| M(n-1) 视觉对拍 | 双侧各 ≥4 次自比后才判跨侧残差 | 待量化；不可在未校准前声称 1:1 |
| M(n+1) 独立运行 | 复制 `src/` 到外部路径，断网安装启动 | 待重跑 |

## §4 权限与验证输入

公共 `/auth`、`/admin-login`、`/key-usage`；`/login` 和 `/register` 是重定向。登录后 `wt000` 只到 `/admin/accounts`、`/admin/proxies`、`/usage`、`/admin/vendor-usage`，具体由 pretty L14008–14037、L85985–86257 裁决。实测的账号池、代理与用量响应是空数据场景；fixtures 应包含响应类型与查询形状，不应硬编码 bearer/cookie。

## §5 风险

| 风险 | 处置 |
|---|---|
| 动态服务端算法/数据库不可下载 | 离线 fixtures 明示来源；无法声称完整生产后端 |
| 美化/切片改变求值顺序 | 不把切片作为单独 ESM 运行；按序重拼并验证 token |
| 字体外联及不同字体度量 | 从账本复制 WOFF2，浏览器零外联，桌面/手机量化 |
| 公共部署的商标、字体和应用版权 | 默认私有、noindex；公开前交由用户决定，不能默认为许可 |

## §6 有意偏差

| # | 源站 | 本地行为 | 原因 | 重新考虑条件 |
|---|---|---|---|---|
| 6.1 | HTML 引用 Google Fonts 远端 CSS/字体 | `src/public` 复制账本字体，HTML 指向本地 CSS | 离线自包含 | 原站改变引用或素材授权另有安排 |
| 6.2 | 源站真实 `/api` 服务端 | 只读观测合同与显式离线 fixture；未知/写请求不伪造成功 | 服务端源未下发，避免远程副作用 | 获得服务端源码及可验证测试环境 |
| 6.3 | 原 HTML 无机器人元信息 | 本地 HTML 增 `noindex,nofollow,noarchive` | 私有默认 | 用户做出公开决定并完成权属审查 |
| 6.4 | 源站会话由服务端发放 | 离线服务进程内 session，口令由环境变量传入 | 不保存真实凭据/token，仍能研究路由 | 获得本地后端合同/测试数据 |
| 6.5 | 原站可能有非空、变化的数据 | fixture 仅重放捕获时空数据状态 | 当前证据是空态，不编造业务数据 | 获得其他授权快照 |

## §Q 怪癖

见 `docs/engine-notes.md` 的 Q1–Q4；照抄、不就地“修正”。

## §7 里程碑日志

### M1–M2（2026-10-09）

- **产出**：单 chunk 与 CSS 镜像，pretty 86,277 行；auth/store/守卫、44 路由与 235 API 表达式索引；60 原始切片和 280 美化切片。
- **验收**：原始切片 live-original 字节一致；美化切片 live-original 字节一致；原/pretty 724,771 token 一致。
- **教训**：`.map` 与 `robots.txt` 的 HTTP 200 可只是 SPA shell；授权账户名称不等于角色。
- **下一步断点**：检查 `src/server.mjs` 的离线授权与 GET 合同（pretty L11440–11555、L14008–14037、L43717–43840），然后浏览器门 L86076–86257 与量化自比。

### M3 换版（2026-10-22）：镜像迁到线上 2026-10-17 build

- **触发**：线上换构建。旧镜像对应 2026-10-09（`index-BWX3RG5e.js` 2,059,848 B / CSS `index-B0E1P3uA.css`）；线上现为 `index-CSkK2mlg.js` 2,132,884 B（sha256 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`）/ CSS `index-BLD2d4ik.css`（sha256 `3d85531106e6d034478bc46329e858ad405f23736f7e369f302e81c1e28bfe6c`），HTML `Last-Modified: Sat, 17 Oct 2026 07:51:51 GMT`、772 B、`Server: nginx/1.27.5`。
- **产出**：`mirror-site` 重抓 20 文件（0 失败 / 0 重定向，67 条 off-host 引用全部是注释与文档链接：www.w3.org 41、github.com 6、bellard.org 6、react.dev 4、reactrouter.com 4、bit.ly 4、api.openai.com 2）；旧镜像整体存档 `archive/mirrors/2026-10-09/`（5.7 MB）；pretty 89,265 行 / 3,594,926 B；618 片美化切片 + 59 片原始压缩切片；`src/public/assets` 换成新 JS/CSS，7 个 SPA shell 重写为 `index-CSkK2mlg.js?v=8b44a6d43b1e`。
- **验收**：`verify-mirror` PASS（0 问题）；`slice-esm` 自检重拼字节等价；`verify-reassembly` 双向等价（618 片 ↔ pretty，59 片 ↔ 原件）；`verify-tokens` 747,725 tokens 相等（旧版 724,771）；`verify-source` PASS；`build --check` PASS；`verify:backend` 14 套 PASS。
- **撤回的本地补丁**：旧 280 片里 `140-cZ.js`（七种 OAuth 模式）与 `278-d_e.js`（列表首载 hydrate 用量）是本地加的，新构建里是**上游原生**行为（`parts/276-fee.js:142` 的 `re === "setup_token"`、`parts/282-Dee.js:120` 的 `/admin/oauth-accounts/usage-windows/all`），故随换版撤回，前端回到纯原件。§6 偏差表不变（1–5 条都是部署层偏差，与构建无关）。
- **接口面变化**：前端 API 调用从旧版不可比（旧压缩 helper 改名）到新版 108 条 `/…` 路径、45 条 `path:` 路由（旧 43 条），新增路由 `/admin/archived-accounts`、`/admin/proxy-errors/:proxyId`；新增族见 `docs/route-api-map.md` 与 `docs/backend-api-inventory.md`。
- **教训**：切片文件名与压缩标识符都是**换版即作废的构建本地坐标**。测试不许硬编码 `source/parts/<name>.js` 与 `cZ/FQ/ZQ/nt` 这类名字，一律用 `src/tests/support/parts.mjs` 按内容签名定位、再用正则从文本里取该构建自己的声明名。
- **下一步断点**：白盒前端测试改签名定位；后端按 108 条调用面补缺口；浏览器门与量化自比在新壳上重跑。
- **浏览器门（新壳实跑）**：本地 `node server.mjs` 起服务后用真实 Chromium 打开 `/admin-login`，与线上同视口（1280×800，fullPage）截图**逐字节相同**（`docs/reports/render/local-admin-login.png` 与 `docs/reports/render/live-admin-login.png`，均 17,672 B，sha256 `c1b4520f01d471d5b21d2928cfd3d44ca812d93e7886a0f624f03463d56da5d8`）；两侧控制台都只有 `/api/auth/me` 401 与 `/api/auth/refresh` 401 两条匿名噪声，无额外报错。
- **线上实测的公开面**（匿名）：`/api/auth/methods` 200 `{"methods":["magic_code"]}`、`/api/auth/features` 200 `{"openaiFeaturesEnabled":false}`、`/api/public/console-identifier` 200 `{"value":""}`、`/api/plans` 200（真实套餐数组，首条 `"name":"管理员套餐"`）、`/api/plans` 之外 `/subscription/pending`、`/me/billing`、`/me/dashboard`、`/clients`、`/groups`、`/admin/system/info` 全 401 `{"error":"Missing or invalid authorization header"}`；`GET /api/auth/refresh` 是 404（Express 兜底 HTML，refresh 只接受 POST）。本地 `/api/plans` 返回 404 `feature_disabled(billing)` 属 §6.2/产品域裁剪的有意偏差，不是缺口。
- **修掉的交付缺陷**：镜像把 Google Fonts CSS 存成无扩展名 `assets/fonts.googleapis.com/css2@@h1cfc6bbbd4cf`，`server.mjs` 按扩展名推断 MIME 得到 `application/octet-stream`，Chromium 以严格 MIME 检查**拒绝应用该样式表**（字体静默回落）。修法：`server.mjs` 增加 `EXTENSIONLESS_CSS = /^css2@@[0-9a-z]+$/`，命中时以 `text/css; charset=utf-8` 提供（注意 hash 段含 `h`，正则不能只写 `[0-9a-f]`）。修后该表 32 条规则生效，`verify:backend`/`verify:production`/`verify:ops` 仍全绿。

### M4 全控制台证据与本地后端（2026-10-23）

- **产出**：以当前目标原件 SHA-256 `4f88be2e…b4fa3` 为基准完成 AST 普查：46 显式路由（含 wildcard）、309 原始调用表达式、273 方法/路径/传输组合、251 路径模板。此前 108 路径是有限正则结果，不再作为全量依据。
- **角色**：目标同一构建有 admin、vendor/admin、vendor/standard、account_viewer、user 五种身份分支，管理员另有管理/用户视角。提供的目标账号实测 vendor/admin；目标子账号列表返回 22 条 standard。其他角色的页面来自源码证据，并未声称在目标全部登录。
- **前端**：保留目标原部件；618 可读片重拼为 pretty 原件，59 压缩片重拼为目标原件，747,725 token 等价。没有为了切换角色另行设计导航。
- **后端**：供应商身份与读模型事务同步、父子隔离、改密与状态更新撤销会话；观察员权限位可读账号池与分组、写操作拒绝。会话、套餐、订阅、订单均持久化；移除计费全局禁用，恢复真实 CRUD/免费流程和未配置付费网关拒绝。
- **目标接口对齐**：依据实测 `/plans` 与 `/subscription/preview`，使用真实“管理员套餐”DTO；不再用演示套餐充当目标数据。补 `GET /admin/invoices/billing-evaluation-failures` 与 `POST /admin/invoices/model-pricing/preview`（`src/source/parts/330-Jte.js:256–386`）。后者为本地受限解释器，目标表单 tier 示例计算 `0.21 / standard`，完整私有求值语义未知。
- **验收**：source、fresh build、frontend、navigation 通过；完整 backend、production 回归退出 0；历史 263 行 API 测试 262 状态通过、1 已知禁用负例、0 失败，33/33 字段/状态断言通过。此清单与 273 静态组合不是相同口径，不能据测试全绿宣布全部目标行为已验证。
- **显式偏差**：开发脚本开启五个本地测试账号及已有 `password_login` 表单，目标 `auth/methods` 捕获仅 magic_code；求值器缺省 token、len 推导、request 别名、类型/复杂度限制见机器差异表；结算未产生 billingFailures；外部依赖、任务轮询等剩余项见 `backend-gaps.json`。Docker 侧仍按用户要求暂不处理。
- **教训**：角色模型、菜单、路由可达、HTTP ACL 和业务成功是不同证据，不能互相替代。接口失败必须保留并修复，不能修改预期状态来消除缺口。
- **下一步断点**：重启本地服务验证五组固定账号和真实套餐 DTO；逐项补剩余任务/外部依赖的目标证据及本地实现，对未知行为继续明确登记。

### M5 策略与 CC 模板闭环（2026-10-24）

- **目标运行证据**：REA `ev_0db67471962c8733b330de56509bca157f98faf25a9bfb99e2a2ef0afbf411e5` 进入原 Native 新建账号第 4 步，未提交创建。三项 GET 捕获确认默认策略引用 wutong（组自身 `is_default=false`），CC 默认名为 `cc-2.1.280-405`。17/17 步完成；主 JS 响应体脱敏超过 provider 预算，因此顶层 incomplete，不能称全量采集完成。契约和具体缺失原因见 `reports/all-consoles-20261023/target-account-form-contract.json`。
- **本地修复**：管理员策略 DTO 使用原 `Qr/La/zd` 字段与缺省值，隐藏供应商仍只返回元数据；共享导入套用策略/选项/分组。CC 保存用户提供 JSON 的原 11 tools 和 2 段非 billing system，补齐原编辑器绑定 DTO、克隆和计数。新建账号在事务内把默认 CC 选择解析成具体模板 ID，默认变更不改绑旧账号。
- **验收**：原 `ute/fee/Ote` 组件通过真实本地 HTTP 回归，包含 Native 供应商默认/固定 CC、分组、持久化。`verify:console/backend/api/source/fresh` 全通过；API 为 262 预期状态通过、1 已知禁用负例、36/36 字段/状态通过。前端原部件未改。重启后 health/readiness 和五组本地账号登录/身份/退出通过，详见 `reports/all-consoles-20261023/local-restart-verification-20261024.json`。
- **未完成**：网关 `ClaudeGateway.upstream()` 尚未消费保存的 CC/兼容选项，仍直接转发入站 JSON；动态 attestation/hash、TLS 和目标私有策略未恢复。模板管理/绑定通过不代表上游伪装生效，不能以此宣布完整 1:1。全部差异登记于 `reports/all-consoles-20261023/backend-gaps.json`。

