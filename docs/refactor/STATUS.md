# 原地技术迁移状态与验收记录

更新：2026-10-30（Asia/Shanghai）

## 当前实现状态

本项目按原地迁移执行；没有 `rebuild/` 平行产品。保留现有页面元素、className、文案、六角色权限、账号/代理/OAuth/上号/计费规则及 Docker 运维功能。

**应用业务源码已迁入 strict TypeScript，生产前端已切换到静态 TypeScript 模块组合。** 原页面片段仅用作差分测试基线，生产不再经虚拟模块组装和执行旧业务 JS。这是源码实现状态，不等同已完成云服务器安装、真实 Anthropic 或所有页面状态的外部验收。

| 范围 | 当前实现 | 保留与验证机制 |
| --- | --- | --- |
| 前端入口 | `main.tsx` → `App.tsx` → `console-application.tsx` → 业务 TS/TSX 模块 | 所有 factory 依赖共同参加 strict 检查，已收敛共享 DTO；不以声明文件代替业务实现 |
| 页面与组件 | 账号/新建/详情/代理/自动上号/用户/供应商/套餐/账单/用量/日志/告警/系统/监控/模板/归档等 | 冻结原活动实现，新旧 DOM、props、事件、请求、状态、异常与轮询差分 |
| 请求与状态 | 原生 fetch、资源 API、4 个 Redux slice、12 个 thunk | token/刷新/重试/Error 身份、角色与主题/localStorage 副作用不变 |
| 路由 | createBrowserRouter + RouterProvider | 原路由树与六角色守卫，不改变路径或可见权限 |
| 样式与组件库 | React 19.2.4、Tailwind 4.2.2 CSS-first、Recharts、lucide-react、@xterm/xterm | 保留 DOM/class、51 主题声明、804 utility、1719 输出声明、58 个 @property |
| API/业务服务 | Express、app/index 分离，`server/src/` 121 个 TS 源文件 | HTTP/资源/领域/OAuth/Claude 转发/worker/计费/监控/集成真实迁移，冻结原实现差分 |
| 运行服务 | 编译后的 TLS sidecar、Docker controller、metrics proxy、log indexer、容器入口、issuer | 原 CLI 与 Compose 调用保持；worker 生命周期及容器启动验证 |
| 认证 | bcrypt、HS256 JWT、CORS 白名单 | 会话撤销与实时角色判断保留；Claude 推理仍为 sk 密钥 |
| 数据库 | pg、纯 SQL migrations、UUID/timestamptz 关系表 | 事务、删除规则、历史账与 numeric 字面值格式保留；非空旧库拒绝静默覆盖 |
| Docker | nginx 1.27.5、Node 22.22.3、内部 API 3000 | Redis/PG/issuer/Redpanda/ES/Kibana/TLS/worker/监控链、一键安装/卸载继续保留 |

### 源码与兼容入口的实际边界

- `server/src/`：**121 个 TS、23,008 行**，不含 SQL、测试、声明或编译产物。
- `server/compat/backend/`：63 个 MJS 中 **61 个仅重导出、2 个仅 CLI 委托**，没有独立业务实现；不是“剩余 63 个待迁移模块”。部分运行时路径解析仍依赖这些兼容路径，不应直接删除。
- 前端 `src/`：**178 个 TS/TSX、27,253 行**，不计 source/public/node_modules/声明。实际生产依赖图包含 **134 个应用 TypeScript 模块、0 个旧业务模块**，来自构建 manifest，不以目录文件数代替生产入口审计。
- `src/api/`：32 个 TS 文件，包括 client、transport 与资源单例，不将其全部称为 32 个独立业务资源。
- `baseline/frontend/source/`、冻结 fixtures、各 seam 和 `baseline/frontend/migration/preserved-console.mjs` 仅用于来源/差分回归。Vite 不再引用 preserved-console 虚拟模块。
- `baseline/frontend/public/assets/vendor/js-yaml-4.3.2.mjs` 是既有第三方 YAML parser，通过明确 TS 消费契约参与打包；不属于待迁移的自有业务 JS。RE2 引擎改用精确同版本 `re2js@2.8.6`，保留原正则语义。
- `baseline/frontend/migration/console-assets.mjs` 仅输出 favicon、原字体和构建摘要；不会复制旧 app-local/index bundle。freshness 覆盖实际 TS/CSS/依赖输入，包括 shell，冻结旧业务基线不再算生产构建输入。

## 已取得的验证证据

### 后端、关系库与运行服务

```sh
npm --prefix server run build
node --test server/test/*.test.mjs src/test/*.test.mjs tests/*.test.mjs
```

真实隔离 PostgreSQL 下 **288/288 通过，0 skip**。日志 `/tmp/cc-refactor-system-20261030/backend-full-tests.log`；测试数据库、专用角色和临时 PG 代理已定向清理。

新的 `cc-refactor-domain` Compose 验收包括：

- 13 个长期生产服务 healthy；Redpanda 初始化成功；真实安装器实例签发/绑定/强制许可激活。
- 真实 PG HTTP/SQL 写读清理、Redis、Kafka ACK、Elasticsearch/Kibana、系统菜单读取、宿主 metrics 和 worker start/restart/stop/remove。
- 六角色通过真实 HTTP 创建及登录，验证层级/可见资源/写入拒绝。
- nginx → Express → 原生 Go uTLS → **内部受控 HTTPS 上游**，执行模型列表、非流式与 SSE；OAuth 使用新 PKCE/state、原手动回调并验证重授权覆盖及 state 单次消费。
- 三次推理的缓存写/读 tokens 与倍率结算持久化：0.5 倍率的两条分别 $0.00585，改为 2 后第三条 $0.0234；历史倍率不改，总计 $0.0351、缓存命中 50%；数据库与控制台一致。
- nginx 深链、Range 206、静态缺失 404、JWT/CORS 和 Kibana 保护通过。
- 121 个后端编译 JS 与运行镜像 SHA-256 一致。前端最终静态入口镜像刷新、浏览器验收及清理结果在 Docker 专项记录补充。

完整日志、非敏感结果文件与清理状态见 `docker/REFACTOR-VERIFICATION.md`。本机受控上游不是真实 Anthropic，不以此宣称外部服务成功。

### 最终静态入口前端

```sh
npm test
npm run build
npm --prefix server run build
```

- 静态入口和生产依赖图测试完成后的前端全套 **441/441 通过、0 skip**。日志 `/tmp/refactor-final-frontend.log`。
- `npm run build` 成功：前端 strict 检查、Vite、产物输入 freshness、单应用 JS/单 CSS及原 CSS 声明等价全部通过。
- 实际 `dist/build-manifest.json` 报告入口 `src/console-application.tsx`、**134 个应用 TypeScript 模块、0 个旧业务模块**；不是只检查源码 import 字符串。
- 输出 CSS 保留 **1719 个声明、58 个 @property**；bundle 大小警告没有屏蔽。
- 后端 strict 构建再次成功，日志 `/tmp/refactor-final-server-build.log`。

- 本地 `dist/build-manifest.json` 与运行中的 nginx 镜像一致：入口 `src/console-application.tsx`，**134 个应用 TypeScript 模块、0 个旧业务模块**，输入摘要 `dbf7da19b5d06261a9bbf62915f4c74508a2fe11213c89e774b7c01e2be60f84`。
- 运行镜像逐文件 SHA-256 核对：121 个 Gateway JS、独立 issuer JS、全部 20 个 web 文件均匹配，证据 `/tmp/cc-refactor-domain/final-image-source-manifest.json`。
- 真实 Chrome 按侧边栏遍历 58 个页面状态：超管 26、供应商 17、用户 7、账号观察员 8，覆盖 34 条路由及账号详情；应用 `pageerror`、控制台错误和 4xx/5xx API 均为 0。唯一记录是 Kibana 自身 CSP 阻止其内联脚本，不是本应用脚本错误。证据 `/tmp/cc-refactor-domain/six-role-browser-result.json`。
- 最终部署检查再次通过 PostgreSQL、Redis、Kafka ACK、受保护 Kibana、系统/监控读取契约和宿主机指标；worker start/restart/stop/remove 返回 running/running/exited/missing。

## 保留的契约差异与未验证事项

以下不应再混写成“业务源码未迁移”：

1. **API 字段兼容：**部分历史监控/许可 API 仍保留 camelCase、既有时间字段；认证 DTO 已同步 snake_case。后续用户要求不能改变原功能/接口语义，不对任意 JSON 全局改键。
2. **历史运行依赖：**保留 RE2、YAML、代理、Redis/Kafka/SMTP 的必要依赖；不声称已变成只含核心白名单的项目。字体保留原本地 Google Fonts 镜像，维持 HTML/CSS/离线显示。
3. **参考部署差异：**保留全部中间件容器与原服务身份，不缩减成参考附件中的两个服务；这是用户后来明确的要求。
4. **原有接口问题：**单个 access-token 导入接口存在迁移前相同的校验限制；当前 UI 使用可工作的批量导入接口。没有借技术迁移偷偷修改此业务规则，详见 Docker 验收记录。
5. **云端和外部服务：**未访问云服务器，也未验证真实 Anthropic、外部代理、真实 SMTP/Webhook 或全平台并发压测。
6. **完整 UI 穷举：**差分覆盖很多状态与事件，实际浏览器回归单列；不声称所有角色每个写操作、所有页面状态都完成像素级验收。
7. **旧数据升级：**当前按已确认空项目部署；非空旧 backend_state 或 SQL 摘要冲突会停止。不能删卷/改 migration 摘要规避。
8. **全发行版安装器：**实际生产 Dockerfile/Compose/许可/依赖验收已执行，不代表所有云发行版的 apt/firewall/公网检测都已穷举。

参考条款逐项边界见 `reference-contract-audit.md`。strict 类型不会替代运行时输入校验，原持久化扩展数据仍经 unknown/操作视图处理，未重新设计原转换规则。

## 清理与版本控制

只清理本次创建的本机隔离容器、卷、网络、镜像、临时数据库和进程；不全局 prune、不触碰无关 Docker 资源或云端。`cc-refactor-domain` 的最终浏览器与镜像核对完成后，已按该项目标签定向清理；无关容器和共享基础镜像保留。

尚未执行此次重构的 commit/push，改动在当前工作树。源码、测试、冻结基线和文档都需要纳入正式提交，临时日志/凭据不是部署依赖。

## 详细记录

- `../backend-refactor-scope.md`、`backend-entries-migration.md`、`backend-service-migration.md`
- `frontend-state-api.md`、`monitoring-console-typescript.md`、`console-shell-typescript.md`
- `reference-contract-audit.md`、`CSS-FIRST.md`、`relational-compatibility.md`
- `server-type-boundary-review.md`、`gateway-runtime-typescript.md`、`runtime-services-typescript.md`
- `../../docker/REFACTOR-VERIFICATION.md`

## 历史快照（不与当前结果累计）

2026-10-29 的 22/33 前端、85/115 后端、48/75 镜像模块等数字是以前阶段快照，保留在专项文档中；本轮静态入口切换前曾通过 269 项前端全套和 36 项上号/系统专项。它们不能作为当前最终产物验收，也不能与当前全套结果累计。
