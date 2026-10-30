# 原地后端路由迁移与验证

日期：2026-10-29。此文档只覆盖本轮路由迁移，不代表全部后端已转换为 TypeScript。

## 已切换的实际运行链

```text
server/src/app.ts
  └─ app.use(runtime.routes)
       └─ server/src/routes/gateway-http.ts（真实 Express Router）
            ├─ 健康、就绪、模型、Messages/count_tokens、Kibana 路由
            └─ console-api.ts（保留原分派顺序）
                 ├─ auth-http.ts
                 ├─ management-http.ts
                 ├─ client-http.ts
                 ├─ generic-resource-http.ts
                 └─ 注入原有专项处理器
```

- 未创建 `rebuild/`，未新增第二套应用，也未更换原控制台页面。
- 原 `server/compat/backend/router.mjs` 的完整内部资源路由迁入六个资源模块，由 `resource-router.ts` 汇总；原路径只重导出编译结果。
- 原 `gateway-runtime.mjs` 中的认证、客户端管理、平台管理、通用 CRUD、控制台分派、HTTP 顶层处理器已经移走；不是仅在 Express 外壳内继续调用旧的 catch-all。
- `BackendError` 的实现搬到 `server/src/services/backend-error.ts`，原 service 文件仍重导出同一构造器，保持 `instanceof` 身份。
- 保留请求体原始流，不在 Messages/SSE 前安装 `express.json()`；请求体大小校验和业务校验继续由原领域处理器负责。
- Router 使用 `caseSensitive: true`、`strict: true`，保留路径大小写和尾斜线规则；未知路径仍交给 Express 默认 404。
- 迁移使用 strict TypeScript 和显式的服务/存储依赖协议。请求边界值在原验证器处理前仍为 `unknown`；没有 `any` 服务方法袋、`noCheck` 或仅靠 `.d.mts` 宣称 JavaScript 受类型检查。

## 刻意保留的业务边界

- `authApi` 只有返回 `null` 才继续下一个处理器；一般处理器只有返回 `false` 才继续；monitoring 原来的 truthy 截断规则不变。
- 原有角色/所有权检查、许可证检查与恢复入口、限流、会话 Cookie、副作用和持久化顺序不变。
- 控制台 JWT 与数据面 `sk-` 密钥保持分离。
- 未在本轮调整价格、倍率、额度、上号逻辑、停用/删除规则或业务缺陷。
- 通用资源创建分支只去除了一个不可达三元分支：groups 创建已提前返回，后续非 groups 分支直接执行原有 `exposed()`。

## 冻结对照与本轮测试

`server/test/fixtures/legacy-*.mjs` 是迁移前代码的测试专用快照，不被生产程序引用。

| 验证 | 内容 |
| --- | --- |
| 资源差分 | 66 路径 × 8 身份 × 6 方法 = 3168 组合；错误/返回形状 1980 组合；路径解码 24 组合；对比状态、正文、服务方法、参数和调用顺序 |
| HTTP 认证与客户端差分 | 登录、验证码、注册、刷新、退出、Cookie、限流、客户端 CRUD/动作 |
| 控制台分派差分 | 六类身份、权限拒绝、许可恢复入口、按原顺序截断分派 |
| 管理差分 | 六角色 × 11 路径 × 6 方法，加 6 个绑定输入 = 402 组合；审批/拒绝/分组绑定/ban/unban/role，检查响应、调用顺序和存储值 |
| 通用 CRUD 差分 | 四角色 × 七资源 × 八路径变体 × 六方法 = 1344 组合，加两个额度失败场景；对比存储状态和原错误响应 |
| 真实 HTTP/SSE | Express 实际监听回环端口，检查 HEAD/路径大小写/尾斜线/原始请求体未被消耗，验证 SSE 写出；另使用原始 `http.request` 验证 dot-segment、编码段、query、方法和 fallback |
| PostgreSQL HTTP | 六角色登录和权限、客户端密钥审批、分组倍率、非流式与 SSE 调用、实际用量/费用写入，及配置/告警/队列/删除语义 |

最终执行：

```bash
npm --prefix server run build
GATEWAY_HTTP_TEST_DATABASE_URL="postgresql://localhost/ISOLATED_TEST_DB" \
TEST_DATABASE_URL="postgresql://localhost/ISOLATED_TEST_DB" \
node --test server/test/*.test.mjs src/test/*.test.mjs tests/*.test.mjs
```

首轮结果：**114 tests，114 pass，0 fail，0 skipped**。包括领域模块的 account lifecycle、真实 JSON 文件系统事务、跨进程锁差分，以及密钥/Vault 三项测试。

随后补上原始 URL 兼容修复，再次 strict build 通过；全部路由差分与 HTTP 测试 **9/9 通过**，新增 1 项原始 HTTP URL 测试。全项目最终回归计数以主验收记录为准。

- 测试运行环境：本机 Node `v26.11.1`，不是 Docker 内固定版本；Docker 验收另行记录。
- PostgreSQL 使用独立新库 `gateway_routes_full_1793276806`，验收后已删除并查询确认不存在。第一轮较小测试集使用的独立库也已删除。
- 未连接云服务器或真实 Claude 上游。HTTP 上游返回由测试控制，用于验证请求、流、结算和数据库链路，不能等同真实 Claude 账号可用性证明。
- 没有执行 Git 提交或推送。

## 后续完成状态与已知边界

本路由阶段之后，专项 OAuth/代理/控制台扩展、系统设置、监控、用量和计费/领域服务均已迁入严格 TypeScript；原 MJS 只保留重导出或 CLI 委托。当前 121 个业务 TS 源文件及全套验证见 `STATUS.md`，本页早期测试数量仅为当时阶段证据。

复核发现并修复了极端原始 HTTP URL 的兼容差异：旧顶层用 `new URL(req.url).pathname` 匹配，Express 默认按原始路径匹配。现在在 Express 路由匹配前按相同 WHATWG 规则归一化内部 `req.url`，缓存原解析结果避免重复解码，保留 query 编码/顺序及空 `?`，不改动 `originalUrl` 与 method；未知路径/SPA fallback 和访问日志恢复使用原始目标。原始 HTTP 实测覆盖 `/x/../healthz`、编码 dot-segment、反斜线、`/api/a/../auth/methods`、`/v1/x/../models`、转义斜线/双重编码段、Kibana 和 callback/404。
