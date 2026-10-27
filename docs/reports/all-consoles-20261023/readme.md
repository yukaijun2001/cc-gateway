# 目标全部控制台静态审计（2026-10-23）

这份报告包含目标构建审计和后续本地后端修复。角色、菜单和路由结论来自本次下载的目标构建；供应商管理员的真实接口响应另存于目标证据目录。菜单与路由守卫还在 VM 中使用隔离 mock 执行，不能把这部分解释成五种身份都已在目标网站登录验证。业务修复只写本地项目，没有修改目标账号或目标业务数据。

REA 对 `src/source/parts` 的角色相关 **8 个部件聚焦分析**记录为 `ev_6a378ae7519aedb46585357c6b176e88646b8b94c957642c32207b0e8f3e7444`，保留方式 `complete-record`。这里的完整保留不等于全量分析：619 个相关文件中其余 611 个不在该次分析范围，图覆盖为 partial。全量路由/API 普查另由 Acorn AST 完成。2026-10-24 对代理任务与供应商用量的 5 个部件补充 REA 分析，父记录为 `ev_b8464d9962545cf6f41be01095258a3cc558b09eaab70a68e0830cc68f6a42a8`，5/5 解析成功，其他 614 个文件未分析。静态分析不代表目标服务端源码已恢复。

## 基线等价性

- 目标 `/assets/index-CSkK2mlg.js`：2,132,884 B，SHA-256 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`。
- `src/readable/index-CSkK2mlg` 的 59 个部件重拼，与本次下载的目标 JS 字节相等。
- `src/source/parts` 的 618 个部件重拼：3,594,926 B，SHA-256 `8b44a6d43b1ef0da8846e571989d74501854e7d156cc06b335c846135fec48a0`，与 `mirror/_pretty/index-CSkK2mlg.js` 字节相等。
- 目标原压缩 JS 与本地排版件的 **747,725 个 token 完全相等**（Acorn 8.14.0）。排版、切片不构成新的自行设计前端。
- `slices.json` 的偏移字段有历史漂移，本报告坐标由实际部件拼接累计行号计算，不使用该偏移字段。

## 控制台身份与导航

| 身份/视角 | 原目标判定 | 菜单项数（OpenAI 功能关闭） | 由原路由守卫直接放行的非通配路由数 |
|---|---|---:|---:|
| 管理员管理视角 | `role=admin`、`cc.viewAs=admin` | 24 | 43 |
| 管理员用户视角 | 同一管理员，`cc.viewAs=user` | 7 | 43 |
| 供应商管理员 | `role=vendor`、`vendor_role=admin` | 6 | 13 |
| 普通供应商 | `role=vendor`、`vendor_role=standard` | 5 | 11 |
| 账号观察员 | `role=account_viewer`，或 `account_pool_view` 权限 | 8 | 16 |
| 普通用户 | `role=user` 且无观察员权限 | 7 | 14 |

这里有 **五种身份的控制台分支**，管理员另外有用户/管理视角；不是六套独立前端。上述可达数包含 `/admin-login`、`/key-usage`、`/login`、`/register` 等公共入口，包含兼容重定向和动态路由模板，不是菜单数，也不是后端已授权接口数。

原目标导航内容：

- 普通用户：总览、用量、请求日志、令牌管理、套餐、账单、设置。
- 账号观察员：普通用户菜单加“观察 / 账号池”。
- 普通供应商：账号池、已归档账号、代理配置、用量、用量统计。
- 供应商管理员：普通供应商菜单加“子账号管理”。
- 管理员管理视角：运营（总览、账号池、已归档账号、策略模板、自动上号、CC 伪装模板、TLS 指纹、账号组、用户与客户端、供应商）；计费（套餐与价格、推广活动）；观测（请求日志、日志推送、审核日志、Key 用量、指标、账号生命周期、告警中心、审计日志）；系统（代理配置、系统、宿主机监控、系统日志）。
- 目标原构建还有“GPT模型映射”，仅 `openaiFeaturesEnabled=true` 时出现在管理员菜单，届时管理员菜单为 25 项。隐藏菜单不会从路由树删除该路径。

`roles.json` 保留了各身份完整菜单、直接通过守卫的路由和原角色条件。页面级字段权限（例如供应商 `can_view_pool_accounts`、策略可见/只读）仍独立于路由守卫，不应只用菜单来判授权。

## 全量显式路由与接口口径

`routes.json` 有 **46 条显式路径定义**：45 个普通/动态/兼容重定向路径，加 `*` 回退。动态模板包括 `/checkout/:planId`、`/admin/vendors/:id`、`/admin/proxy-errors/:proxyId`。每条都给出所属部件、部件行、排版件行和嵌套守卫。它纠正了只扫描唯一 `path:` 字符串时漏计通配路由的口径。

`api-calls.json` 由 Acorn AST 遍历产生，覆盖 **309 个原始 API 调用表达式**：301 个 JSON 封装 `Q()`、2 个文本封装 `c4()`、5 个公有接口直接 `fetch()` 和 1 个刷新 token 的直接 `fetch()`。不重复计算封装内部的两次 fetch，也不把 preload 资源 fetch 当业务 API。

经条件分支展开后共有 **273 个“方法 + 路径模板 + 传输方式”组合、251 个路径模板**。同一语义资源的不同查询参数和局部动态标识符没有归一化成一个“后端接口”，所以这是客户端调用模板数量。每项保留：HTTP 方法、动态路径、源参数表达式、分支条件、部件文件名、部件行、排版件行。`Du(e)` 的 Docker 路径前缀、变量间接传入路径、条件创建/修改和生命周期路径已解析/登记。**没有全量后端响应验证，更没有恢复出目标服务端原始源码。**

旧 `docs/census/api-calls-20261017.tsv` 的 160 个双引号调用点/108 路径是有限正则普查，不能称全部接口。旧 `docs/route-api-map.md` 大部分仍指向 2026-10-09 的旧构建，不能拿其符号和行号替代本报告的当前坐标。

## 本地实现差异与未完成点

`backend-gaps.json` 是可机读差异表；其来源指当前 HTTP 调度链 `src/server.mjs`，没有把独立测试路由器的占位分支误当成实际服务器行为。

1. **计费接口恢复并补齐两个 HTTP 缺口。** 当前 `product-scope.mjs` 不再拦截计费；活跃 HTTP 链已恢复 `/plans`、`/subscription/*`、`/me/billing`、`/admin/plans/*`、用户订阅/余额调整、`/admin/invoices/model-pricing` CRUD 与 `/admin/campaigns/*`。`GET /admin/invoices/billing-evaluation-failures` 读取本地持久化失败记录；`POST /admin/invoices/model-pricing/preview` 按目标表单可见的表达式语言计算 `cost/tier`。源坐标为 `src/source/parts/330-Jte.js:256–386`；目标示例的本地计算结果为 `0.21 / standard`。两项现在均通过状态和字段断言。网关结算尚未写入失败集合，私有目标求值器的完整语义、错误行为仍未知，不能报告完整计费引擎对等。
2. **Docker 控制台：** 列表/日志声明 `available=false`，会话重启、容器重启、终端票据操作为 503 `dependency_unavailable`。原前端还建立 `/_console/ws/:dockerId?ticket=...&session=...` WebSocket，此链路不是 JSON API 普查的一部分；没有 Docker 依赖时不能声称功能对等。
3. **模型映射与账号类型：** Claude/OpenAI 模型映射写接口主动返回 409 `feature_unavailable`；账号创建 API-key 分支主动 404 `feature_disabled`。原前端存在这些模式，但实时站点功能标志可能控制可见性。
4. **代理测试任务已补齐连通性闭环，质量测速仍有缺口。** 本地实现启动、latest、进度、问题列表、并发、取消、持久化和服务启动恢复；实际经代理请求上游。失败禁用按原 UI 文案等待 2 秒二次确认。目标运行证据只覆盖空任务及失败导入，非空任务 DTO 和 worker 存储属于基于客户端的重建。目标私有延迟/上传测速地址没有恢复，非空 `quality` 任务明确失败，不伪造速度或健康标记；导入目前只做连通验证，尚未达到原 UI 所述上传质量检查。OAuth 重新授权的 run-id 轮询仍为固定 `not_found`，不能说已对等。
5. **客户端来源 IP：** 当前返回 `ips=[]`、`total=0`、`recorded=false`，没有真实来源 IP 采集。
6. **通知与 Kibana：** 告警测试/重试实际走未配置投递适配器，Kibana session 为 null；不能报告为成功投递/会话已创建。
7. **组件监控与外部集成：** 某些组件状态固定 `not_configured`；OAuth、Kafka、license 有可配置适配器代码，但未配置状态和已经完成真实集成是不同结论，需要配置后独立验证。
8. **供应商异步用量查询已按实际响应修复。** 目标 vendor/admin 创建任务为 202 `queued`，自己的任务读取 200，未知任务 403；不能把未知任务拒绝误读为整个功能禁止。当前 HTTP ACL 已放行供应商查询，完成结果采用字符串 `cost/tokens`、数字 `requests/model_usage`，保留 24 小时过期、409 冲突、取消、100 条分页及上海时区桶。聚合/去重/精确十进制/本地 worker 是按契约重建的实现，目标私有服务端算法未恢复。
9. **重复账号确认响应层级修正。** 原 `a0()` 把完整 JSON 放入 `Ia.detail`（`046-l4.js:16–24`），`fee()` 从该对象直接读取 `overwrite_allowed/existing/replace_mode`（`276-fee.js:189–228`）。本地旧响应额外嵌套 `detail`，测试包装器恰好做了相反的拆层而遮蔽问题。现在响应和测试包装器一起对齐原语义，原前端实际弹出“确认替换”并重试通过。此为源码推导合同，没有冒充目标重复导入的运行证据。
10. **策略模板补齐原编辑器字段和新账号套用。** 实际浏览器曾在 `/admin/policy-templates` 抛出 `Cannot read properties of undefined (reading 'account_type')`，原因是供应商可读的默认模板只有元数据，本地把它直接交给需要 `template.policy` 的管理员原组件。当前管理员 DTO、POST/PATCH 与原 `298-ute.js:14–48` 的 `name/description/group_ids/policy/account_options` 对齐，移除旧 `rules` 占位。缺失字段采用原客户端 `Qr/La/zd` 的缺省值与归一化，测试直接执行这些原符号逐项比较。原始捕获元数据未被读取投影改写，隐藏策略的供应商响应仍不暴露 `policy/rules/account_options`。共享导入流程现在按 `policy_template_id` 套用策略、请求选项和分组；模板修改/删除不反向改动已建账号。**目标私有默认策略不可读，缺省回填、显式覆盖优先级和未知模板的本地错误属于登记的推导实现，不是目标后台运行证据。** 普通供应商原客户端显示创建入口，但当前导入权限仍限定管理员/供应商管理员，其真实目标 ACL 尚未验证。
11. **CC 模板从数量摘要补为用户提供的真实载荷。** 项目自包含保存 `src/fixtures/cc-2.1.280-template-11tools.json`，与用户文件逐字节相等：81,540 B，SHA-256 `941d4098fee03cad38652b0ea64f8fd96ef7385bfd7cdb1ab8a898e1920a7d50`。11 个工具定义和 2 段非 billing system blocks 原样写入，按原编辑器文案只过滤 billing-header，不添加占位环境或自行编造工具内容。这份载荷**来自用户文件，没有宣称独立恢复了目标管理员私有 system/default**。启动只补齐未编辑的摘要种子，不覆盖后续手工保存的模板；快照导入仍保留捕获范围。补齐原编辑器要求的 `bound_accounts:[{id,name}]`、实际绑定数和数组计数；修复克隆时 `id:undefined` 覆盖生成 ID 导致不能插入的问题，并按原筛选器记录 `source=cloned`。
12. **新建账号保存解析后的 CC 默认模板。** 原 `273-ree.js:17–29` 将空选择转成 `undefined`，`276-fee.js:318–327,353–363` 因此省略 `cc_template_id`；原提示 `276-fee.js:1363–1375` 明确“创建时会保存解析后的模板”。本地旧实现把这类提交存成 null，现在在插入/替换事务内解析为当时默认模板的具体 ID；显式选择保留对应 ID，之后修改部署默认项不会改绑旧账号。实际 HTTP 回归执行原 Native 供应商 `fee` 表单，覆盖默认/固定模板、策略带入分组、文件持久化、默认变更和删除解绑。**创建后的绑定语义来自原客户端，未向目标提交账号创建。** 未知模板的本地 400 `cc_template_not_found`、无默认模板时直接 API 保存 null 是登记的重建选择，不是目标已观测的错误契约。
13. **实际 CC 请求改写仍缺失。** `src/backend/claude-gateway.mjs:218–243,323` 的 `upstream()` 直接 `JSON.stringify(payload)` 转发，没有读取账号 `cc_template_id`、模板 tools/system 或 `promptOverride/promptEnv`。因此编辑器、载荷和绑定可运行不代表 CC 伪装已在上游链路生效。目标摘要中描述的动态 `cc_version/cch`、占位符替换、入站/profile UA 和 TLS 行为尚未恢复；不能凭描述或用户样本编造这些私有算法。

2026-10-24 补充 REA 真实目标新建账号证据 `target-account-form-evidence.json`（`ev_0db67471962c8733b330de56509bca157f98faf25a9bfb99e2a2ef0afbf411e5`）：登录身份确认为 `vendor/admin`；进入 Native 新建账号第 4 步，CC 默认项为 `cc-2.1.280-405`，`wutong` 已勾选，未点击创建。`target-account-form-contract.json` 由生成器从捕获的响应解码、校验 SHA 并保留事务/事件坐标，三项 GET 为 `/api/admin/groups`、`/api/admin/cc-disguise-templates`、`/api/admin/account-policy-templates`。**目标 wutong 的 `is_default=false`，默认勾选来自 default 策略的 `group_ids`，不能把这两种“默认”混为一谈。** 若分组尚未加载就打开弹窗，原站也会出现“引用已删除分组”的提示并未勾选；历史证据 `target-account-form-group-race-evidence.json` 保留该时序，不修改原前端去掩盖。

本次 17/17 步完成，保留 105 事件、0 丢弃；21 请求均有响应并结束，没有未完成请求。顶层仍为 `incomplete`、`equality_eligible=false`：主 JS 的响应体在 provider 脱敏时超过分配预算（14,000,000 B，观测分配 82,212,984 B），该体不可用；以上三项契约响应均已完整捕获。响应字节来自 Playwright API，不等于验证了线上 wire bytes，provider 的补取机制也不能证明字节源自原始事务。目标写请求仅有认证登录和 refresh，没有提交业务修改。

策略模板 8 个原部件的补充 REA 静态记录为 `ev_020cf267e51df393da9030de9da6e3edacd22c704da07fc4ec33fb304ee6f062`；619 个清单文件中 611 个未选中，图覆盖 partial。它用于定位客户端契约，不是目标服务端源码。

2026-10-23 的真实浏览器场景还依次打开 `/admin/accounts`、`/admin/archived-accounts`、`/admin/proxies`、`/usage`、`/admin/vendor-usage`、`/admin/vendors`，六页停留 URL 和标题一致，供应商管理员导航为原目标六项。证据 `artifacts/target-console-audit-20261023-192520/console-runtime-evidence.json` 保留 17 步、388 事件；capture 有一条网络内容遗漏，`completeness.status=incomplete`、`equality_eligible=false`，部分响应未完成，因此不能称所有响应已完整获取或像素验收已通过。

供应商创建现已事务性同步 `users` 登录身份与 `vendors` 读模型，创建后可登录；父子范围、权限更新和会话撤销已回归。`role=user` 加 `account_pool_view` 的观察员已可读取账号池和分组，写操作仍拒绝。真实目标 `/plans` 和 `/subscription/preview` 的只读响应在 `artifacts/target-console-audit-20261023-192520/billing-readonly-evidence.json`，公共套餐 DTO 保留目标的字符串价格、字符串额度和 null 字段。

本地求值器的缺省 token、推导 `len`、request 字段别名、类型/复杂度限制属于显式登记的本地实现选择，见 `backend-gaps.json` 的 `billingRecovery.localChoices`。目标 admin 定价接口没有当前账号可访问的运行时证据。

`src/backend/admin-domains.mjs` 和 `src/backend/router.mjs` 被独立单元测试导入；当前 `src/server.mjs` 没有使用它们作为 HTTP 总路由。它们的 `updated:0`/offline 等占位分支另需维护，但不能仅凭这些文件断言实际 HTTP 路径也如此。

## 验证记录

新增 `src/tests/frontend/all-console-navigation.test.mjs`，直接执行目标部件，四组全部通过：

1. 五种身份、管理员用户视角、权限型观察员的菜单/标题，以及 OpenAI feature gate。
2. 原认证守卫与 admin/vendor manager/account viewer 路由矩阵、供应商主页重定向。
3. 45 条路径加 wildcard、全部菜单入口确实通过其真实守卫、兼容路径跳转。
4. 后台登录表单 POST 字段和五种 mock principal 的原目标登录后导航（vendor → `/admin/accounts`，其他 → `/admin`）。这只证明客户端表单逻辑，不能推出所有角色都应从后台入口登录。

另外，618 部件重拼门、59 原始部件对本次下载目标重拼门、747,725 token 等价门全部通过。控制台清单分析没有修改 source part；后续本地计费恢复的改动和结果另见本节下述记录。

后端收尾验证使用独立临时数据，不访问目标站：

- `npm run verify:backend`（2026-10-24）：完整回归退出 0，新增真实代理请求、并发上限、任务取消、重启恢复、2 秒确认与失败导入不插入测试；见 `local-backend-20261024.log`。
- `npm run verify:api`（2026-10-24）：历史清单 263 行，262 个预期状态通过、1 个 API-key 创建禁用为已知负例、0 个失败；36/36 项字段和读写检查通过；见 `local-api-contract-20261024.log`。测试现在等待异步任务完成，POST/GET 分别校验 queued 和结果类型。
- `npm run verify:console`（2026-10-24）：原前端表单、详情、批量操作、用量返回、实际 HTTP 集成通过；57 个方法/路径请求，HTTP 断言次数取决于任务轮询次数（本次 139）；见 `local-console-20261024.log`。
- `npm run verify:navigation`（2026-10-24）：五种 mock 身份、管理员视角、真实守卫、原目标登录跳转全部通过；见 `local-navigation-20261024.log`。
- `npm run verify:production`（2026-10-24）：health、readiness、持久化会话、重启、撤销及清理通过；见 `local-production-20261024.log`。

策略/CC 修改后的最终回归另存为 `local-backend-policy-20261024.log`、`local-console-policy-20261024.log`、`local-api-policy-20261024.log`、`local-source-policy-20261024.log`、`local-navigation-policy-20261024.log`、`local-production-policy-20261024.log`，全部退出 0。API 清单仍为 262 项预期状态通过、1 项已知禁用负例、0 项失败，字段和状态检查 36/36。新增 `src/tests/frontend/policy-template-integration.test.mjs` 使用独立临时服务器和实际 HTTP，执行原 `ute/fee/Ote` 组件：覆盖策略字段/隐藏、模板套用/覆盖/持久化、CC 文件 SHA 与数组原文、编辑/克隆/默认/删除/账号解绑。最终控制台 HTTP 集成包含 57 个方法/路径请求，本次 140 项 HTTP 断言。

CC 默认绑定修复后另执行 `verify:console`、`verify:backend`、`verify:api`、`verify:source`、`verify:fresh`，五项全部退出 0；日志为 `local-{console,backend,api,source,fresh}-cc-binding-20261024.log`。原 Native `fee` 新增默认/固定 CC 选择和持久化断言；控制台 HTTP 集成本次 139 项断言、57 个方法/路径请求。API 仍为 262 项预期状态通过、1 项已知禁用负例、0 项失败，字段和状态检查 36/36。前端部件未改动，源重拼与 token 证据继续成立。

REA 本地浏览器回放共访问五种身份的 **50 个菜单页面**：管理员 24、供应商管理员 6、普通供应商 5、观察员 8、用户 7，最终页面异常为 0。管理员策略修复后记录为 `browser/admin-policy-fixed-evidence.json`（`ev_d19723403ac3a7771d1784da32b573ab5d83ce1395d5cd4de07ed1b27d964507`）。**仍有 Kibana iframe 的真实请求失败 `net::ERR_BLOCKED_BY_RESPONSE`**；外部会话未配置，本地 framing 策略阻止嵌入，未通过放宽安全头或伪造会话掩盖。导航中断的 `ERR_ABORTED` 与登录前 `/auth/me`、`/auth/refresh` 的 401 在证据中分别保留，不能将“页面异常 0”表述为所有网络请求成功。

策略编辑器展开请求兼容选项、CC 编辑器读取完整工具/system、新建 CC 从系统模板填充的补充浏览器记录为 `browser/template-editors-evidence.json`（`ev_294d7a28a4bd8c4ac7d3f31e5c9c5b7e0b4e0c1a32cf0634ada7e469a91662f3`），20/20 步完成，0 页面异常，采集 complete、无事件遗漏。第一次因按钮 accessible name 不完整而超时，原失败证据保留为 `browser/template-editors-locator-failure-evidence.json`；没有为使脚本通过而修改前端。较早管理员策略崩溃证据保留为 `browser/admin-pre-policy-fix-evidence.json`。`browser/summary.json` 可用 `node docs/reports/all-consoles-20261023/summarize-browser.mjs` 重建。

上述回放证明本地原前端在这些菜单和交互上可运行，不等于全目标后端、所有可点击流程或逐像素 1:1 验收已完成。

测试 id250 的 token-only 请求省略 `request` 字段，与目标表单 JSON 序列化一致；没有把空字符串解释成合法 request，也没有放宽求值结果断言。263 行历史测试清单不等于当前静态普查的 273 个组合全覆盖，更不代表 263 项都已在目标运行验证。

可持续使用的本地账号和登录入口见 `../../DEVELOPMENT-ACCOUNTS.md`；这些账号不是目标网站密码。开发启动脚本额外启用目标已有的 `password_login` 表单，目标捕获配置仅为 `magic_code`，属于本地开发配置差异。

最新代码已通过 `stop.sh` / `start.sh` 重启到 `http://127.0.0.1:3000`。重启后 `/healthz`、`/readyz` 均为 200，五个测试账号逐一密码登录、`/auth/me` 身份校验和退出均成功；管理员详情接口确认默认 CC 模板确有 11 个 tools、2 段 system。结果保存在 `local-restart-verification-20261024.json`，不含会话 token 或密码。核验只读模板及创建/撤销测试会话，没有提交账号池或模板业务修改。

复跑命令（项目根目录）：

```sh
node src/tests/frontend/all-console-navigation.test.mjs
node src/tests/backend/product-scope.test.mjs
node src/tests/http/api-contract-test.mjs
node scripts/verify-reassembly.mjs --dir src/source/parts --against mirror/_pretty
node scripts/verify-reassembly.mjs --dir src/readable/index-CSkK2mlg --against ../artifacts/target-console-audit-20261023-192520/scripts
node scripts/verify-tokens.mjs ../artifacts/target-console-audit-20261023-192520/scripts/index-CSkK2mlg.js mirror/_pretty/index-CSkK2mlg.js
node docs/reports/all-consoles-20261023/generate.mjs
node docs/reports/all-consoles-20261023/summarize-browser.mjs
```

生成器使用本机 npm 缓存中已安装的 Acorn 8.14.0，不修改项目依赖；其他机器可设置 `CONSOLE_AUDIT_ACORN` 为该版本模块的绝对路径。
