# 后端原地重构范围与兼容性审计

审计日期：2026-10-30。基线为原地重构开始时的活动实现及冻结 fixtures。后端业务实现已迁入 strict TypeScript；此结论与云端部署、真实上游或所有第三方功能验收分别记录。

## 已实施的技术迁移

| 范围 | 当前实现 | 说明 |
| --- | --- | --- |
| HTTP 装配/启动 | `server/src/app.ts`、`server/src/index.ts` | Express；装配与监听分离；导入 app 不监听端口。 |
| 原业务入口 | `server/compat/bin/server.mjs` → `server/dist/index.js` | CLI 入口仍可用，运行同一个 Express 应用；原 OAuth、上游转发、后台 worker 和业务路由继续运行。 |
| 控制台认证 | `server/src/services/console-auth.ts`、`console-sessions.ts` | bcrypt、HS256 JWT；JWT 验证后仍查询会话撤销状态和当前用户。Claude 数据面仍使用 `sk-`，不接受控制台 JWT 替代。 |
| 权限/HTTP 辅助 | `console-authorization.ts`、`http-body.ts`、`login-limiter.ts` | 迁入严格 TS；角色边界与原实现对照。 |
| CORS/错误处理 | `server/src/middleware/` | 白名单、预检与统一 JSON 错误；未匹配路由保留 Express 默认 404。 |
| 请求计费 | `request-billing.ts`、`billing-expression.ts` | 原价格选择、缓存/倍率计算和表达式语言迁入 TS，原模块路径重导出同一实现；没有修订既有计费算法。 |
| PostgreSQL | `server/src/db/`、SQL migrations | 原整库 JSONB 改为关系表，迁移校验和与事务；通过原领域仓储接口接入。 |
| HTTP/资源路由（续轮） | `server/src/routes/` 16个TS模块 | Express真实挂载；auth/client/管理/通用CRUD/控制台分派，不再以原catch-all承接所有请求；URL/SSE/错误行为有差分。 |
| 业务与领域模块 | `server/src/domain/`、`services/`、`routes/` | 包含设置、模型/价格、归属、生命周期、OAuth、Claude 转发、上号、计费、套餐、代理、监控、日志及集成；原路径仅重导出。 |
| 运行服务 | `server/src/runtime/` | TLS sidecar、Docker 运行时控制器、metrics proxy、日志索引器、容器入口及文件 worker 都运行 TS 编译产物。 |
| 授权签发器 | `docker/license-issuer/issuer.ts` | 独立 strict TS 构建；原 CLI 路径保留，实例绑定和签发协议不变。 |

`server/tsconfig.json` 启用 `strict` 和 `noUncheckedIndexedAccess`。没有通过 `allowJs/checkJs:false` 把旧业务伪称为已严格检查。

实查 `server/src/` 为 **121 个 TypeScript 源文件、23,008 行**，不包含 SQL、测试、声明和编译产物。`server/compat/backend/` 的 63 个 `.mjs` 仅剩 61 个重导出与 2 个 CLI 委托入口，没有独立业务实现。保留这些文件用于原模块路径、模块身份和 CLI 兼容，不能误计为 63 个未迁移业务模块。第三方库与构建/测试脚本不在业务 TS 计数中。

## 按用户最新要求保留的产品行为

曾在开发过程中发现的业务问题没有夹带进本次技术重构：

- 供应商/总代理的分组 HTTP 写权限没有扩展，保留旧 HTTP 权限边界。
- `/admin/users` 创建/修改业务实现保持原实现，不顺带重做字段校验和用户管理。
- `/auth/me` 没有新增修改密码功能。
- 分组列表没有新增归属过滤或新展示字段。
- 计费表达式 `len` 保留原计算式，不顺带改变一小时缓存的计数规则。
- 生产管理员的初始账号/密码行为保持原实现；只改变密码哈希算法和数据库 UUID。
- 会话 refresh 保留原 resolve → revoke → create 顺序，不夹带新的并发策略。

## 明确的技术契约变化

1. 控制台 `sess_` 变为签名 JWT；生产必须提供 `JWT_SECRET`，且至少 32 字节。旧会话不可继续使用。
2. 新密码只使用 bcrypt；当前按用户确认的空项目处理，不提供旧 scrypt/SHA-256 哈希兼容迁移。bcrypt 输入不得超过 72 UTF-8 字节，避免静默截断。
3. 认证 DTO 使用 `access_token`、`verified_token`、`needs_username`、`expires_at`、`is_new_user`、`openai_features_enabled`；浏览器和部署脚本必须同步。
4. 普通主动错误使用 `{"error":"描述"}`；Claude `/v1` 上游协议不改为该对象。
5. 静态内容由 nginx 提供，API 进程不再返回旧 SPA 静态文件。`/api/auth/callback` 和裸 `/admin/kibana` 必须在 nginx 走 SPA；`/admin/kibana/` 子树继续走已认证后端代理。
6. 业务 ID 为 UUID v4；固定 seed/TLS 标识同步换成 UUID，不能依赖旧前缀字符串。
7. 生产不再接受 JSON 文件作为业务持久化；已有非空旧 `backend_state` 数据库拒绝静默覆盖，需按已确认的空项目部署方案处理。

## 当前后端验证（2026-10-30）

在新建隔离的真实 PostgreSQL 测试数据库下执行：

```sh
npm --prefix server run build
node --test server/test/*.test.mjs src/test/*.test.mjs tests/*.test.mjs
```

结果 **288 tests、288 pass、0 fail、0 skip**；日志 `/tmp/cc-refactor-system-20261030/backend-full-tests.log`，构建日志同目录 `backend-build.log`。测试数据库和专用角色已删除，临时 PG 代理容器已移除，既有独立 Compose PostgreSQL 未受影响。

覆盖原权限/认证/资源路由、业务与领域新旧差分、SQL 关系库/格式/删除语义、真实 HTTP 与受控上游转发。Docker 服务、issuer 和云端边界另见 `docker/REFACTOR-VERIFICATION.md`；其 121 个编译 JS 的镜像 SHA 验证不能与前一阶段 48 或 75 文件记录混用。

这不代表真实 Claude 账号、外部代理、SMTP 或云服务器已经验收。过去阶段测试数字在下文作为历史保留，不和 288 相加。

## 上一轮执行的验证（历史记录，不与续轮相加）

```bash
npm --prefix server ci --no-audit --no-fund
npm --prefix server run build
GATEWAY_HTTP_TEST_DATABASE_URL=postgresql://localhost/gateway_http_refactor_test \
  node --test server/test/*.test.mjs src/test/*.test.mjs
```

本机执行结果：85 个测试，85 通过，0 失败、0 跳过。宿主 Node 为 26.11.1，`npm ci` 对固定的 22.22.3 给出 engine 警告；Docker 中固定 Node 版本的验证由独立部署报告记录，不能将宿主结果冒充 Docker 结果。

最终复验：`npm --prefix server run build` 再次通过。旧本轮测试库保留了修改前 `001_relational_store.sql` 的校验和，首次复跑被迁移完整性检查拒绝（84 通过、1 初始化失败）；没有绕过校验或改写旧校验和。随后以新建空测试库 `gateway_http_refactor_final_1793271641` 重跑，同一命令 85/85 通过，0 跳过，日志为 `/tmp/gateway-final-backend-tests.log`。新旧测试库已按任务要求定向清理。

覆盖内容：

- bcrypt、JWT HS256/错误算法/签名/过期/必要 claims、会话撤销、禁用用户和实时角色变化。
- 真正 HTTP 监听下的 Express 登录、当前用户、分组读取、默认 404、CORS、JWT 与 sk 区分。
- PostgreSQL 六角色登录/基础资源读取/权限边界；超管分组倍率变更；普通用户生成 sk、超管审批。
- 网关经真实 HTTP 转发到**受控本地上游**，一次非流式、一次 SSE；不是伪造网关返回，也不是真实 Anthropic 验证。
- PostgreSQL 实际产生两条用量：input 100、output 20、cache write 200、cache read 300；倍率 0.75；客户端累计 `used_usd=0.00216`。
- 已有 OAuth、模板选择、上号 worker、供应商层级、模型列表和计费回归测试。

额外与 HEAD 原函数直接比较：

- 672 组角色 × 路径 × HTTP 方法权限返回值完全一致。
- 66 个计费表达式结果/错误完全一致。
- 36 组模型结算价格、缓存和倍率组合完全一致。

## 审计发现与回归缺口

- 关系表新外键的删除行为差异已修复：去除改变旧行为的 target 侧 FK，保留 UUID/索引与 credential/link parent CASCADE。真实 HTTP/PG 验证了仍被账号/策略引用的分组、被过期订阅/订单引用的套餐、被资源引用的用户删除后保持原 ID 引用；原 TLS/proxy 的 409、模板解绑和 proxy 批量软删除继续保留。详见 `docs/refactor/relational-compatibility.md`。
- PostgreSQL numeric 格式规范化差异已修复：无固定 scale 的 numeric 配合轻量格式 metadata，保留 `"0.50"` 等原字面值而不重复存储金额。额外覆盖 null/空数组/重复数组，以及原 JSON 的非 canonical boolean/string/date 类型，避免 PostgreSQL 静默强转；普通字段仍存真实关系列。关系库负责人报告真实 PG 的 relational-store、delete-preservation、console-contracts 合计 5 项通过。
- 普通 API 仍有历史 camelCase DTO（例如部分监控/图表），仅认证链已完成显式 snake_case 切换；不宜对用户模板等任意 JSON 全局改键。
- 六角色测试不是每个菜单和所有写操作穷举；生产 Cloud IP、真实 Claude 新授权/调用、第三方邮箱和代理、并发压测尚不在上述测试范围。
- 引入 TS 编译产物后，运行旧 `server/compat/bin/server.mjs` 或旧测试前必须先构建 server；部署 Dockerfile 已负责构建。

## 本地联调资源

浏览器测试曾使用 `127.0.0.1:3300` 与独立测试数据库，六开发角色按原 fixture 初始化，未访问云服务器。最终联调转由 Docker 19880 承担，3300 已通过 SIGINT 正常关闭，监听检查为空。

本代理创建的四个数据库已定向删除：`gateway_http_refactor_test`、`gateway_browser_refactor_test`、`gateway_http_refactor_final_1793271641`、`gateway_browser_refactor_final_1793271688`。未删除无关数据库，未执行全局 Docker prune。

新增文档、`server/test`、`src/test`、`test`、`tests` 和 `src/terminal` 文件经 `git check-ignore` 检查没有被忽略，`git status --untracked-files=all` 可见，能够纳入提交。本代理未 git add、commit 或 push。
