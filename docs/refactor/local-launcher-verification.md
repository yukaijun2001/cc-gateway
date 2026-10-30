# 本地一键启动技术兼容修复

日期：2026-10-29。仅修改本地启动/停止与 Vite 转发配置，不修改业务规则，也不改变云端 Docker 运行方式。

## 回归原因

旧 `start.sh` 只执行 `src` 前端构建后启动 `server/compat/bin/server.mjs`，没有构建新增的 `server/dist`。Express 拆分后不再返回 SPA 静态内容，但旧脚本仍把 API 地址打印为控制台地址。新空文件库场景下，先启动侧车也会因尚无状态文件返回 503。

## 实现

- `PORT` 保留默认 3000，作为原控制台访问入口；Vite 在该端口提供原页面。
- `LOCAL_API_PORT` 默认 3001；Express 默认仅监听 `LOCAL_API_HOST=127.0.0.1`，Vite 转发 API。
- 本地默认 `PUBLIC_BASE_URL` 和 `CORS_ORIGINS` 使用外部控制台地址（默认 `http://127.0.0.1:3000`），不误设为内部 API 3001。显式环境配置优先；Docker 不使用该脚本。代理 `changeOrigin=false` 保留浏览器原 Host/Origin。
- 代理保留 `/api`、`/v1`、`/_console/ws`、健康检查和受认证的 Kibana 子路径；`/api/auth/callback` 和裸 `/admin/kibana` 仍是 SPA 页面。
- 检查 root/server/src 三处依赖，缺失或不匹配才 `npm ci`；先构建后端，再经原 `src build` 入口构建前端。
- 无显式 JWT secret 的非生产启动自动生成 `.jwt-secret`，随机 48 字节、0600 权限、排他创建，持久复用且不打印内容。生产不生成后备 secret。
- 原 sidecar、可选 infra 和 webhook 流程保留；空库先由 API 初始化，再启动 sidecar。
- `stop.sh` 对本项目 PID 做身份检查，依次关闭控制台、API、sidecar、webhook 和由本项目启动的 infra。
- 可选 `LOCAL_DATA_DIR` 隔离本地运行文件；不设置时沿用 `src/.data`。
- `createConfiguredStore` 已核验：无 DATABASE_URL 的非生产启动仍使用原 JsonStore；生产仍强制 PostgreSQL。没有改动持久化选择规则。

兼容边界：旧本地 `src/.data` 内 scrypt/SHA-256 密码或旧会话不能直接用于新版 bcrypt/JWT 登录。启动器不自动重置账号、转换密码或删除用户数据；按本轮空项目部署前提需要全新本地测试时，使用 `LOCAL_DATA_DIR` 指向独立空目录。`LOCAL_API_PORT=3001` 是本地启动器设置，不改变生产 Docker 端口和部署默认值；其默认监听地址是回环地址，不对外网暴露。

## 实际验证

使用 `mktemp` 创建本轮专用目录，清除 DATABASE_URL/REDIS_URL 等外部连接变量，执行：

```bash
LOCAL_DATA_DIR="$TEST_DIR" START_INFRA=false START_WEBHOOK_RECEIVER=false \
LICENSE_ENFORCEMENT_ENABLED=false CLAUDE_USAGE_REFRESH_ENABLED=false \
ONBOARDING_WORKER_ENABLED=false HTTP_ACCESS_LOG=false ./start.sh
```

验证结果：

1. root/server/src 依赖检查通过，后端与前端构建成功。
2. 默认 `3000` 提供 `/admin-login`、`/auth`、`/admin/kibana`、`/api/auth/callback` 四个 HTML 路径，均 HTTP 200，包含原 `#root`。
3. `/healthz`、`/readyz` 通过 Vite 转发均为 HTTP 200、`ok=true`。
4. `/src/main.tsx` 返回有效转换模块；`/api/auth/methods` 返回真实 API JSON。
5. 使用原本地管理员 fixture，经 3000 代理实际登录和 `/api/auth/me` 成功；JWT 用本地 secret 按 HS256 验签成功。
6. `.jwt-secret` 文件权限实测 0600。
7. 重复 `start.sh` 复用原三个 PID，不重复启动。
8. 完整 stop → start 后，旧 JWT 仍能查询原会话，验证本地签名密钥持久性。
9. 最后执行两次 `stop.sh`，第二次正常报告已停止；3000/3001/39090 无剩余监听，PID 文件已移除。
10. `node --test test/*.test.mjs` 共 15/15 通过；`bash -n start.sh stop.sh` 通过。
11. 最后新增的公共地址默认值再次真实启动验证：API 进程的 `PUBLIC_BASE_URL`、`CORS_ORIGINS` 均为外部 3000；携带 3000 Origin 的 Vite 代理会话请求及直接 API 健康请求均 200，返回允许的原 Origin。

没有启动 Docker 中间件、webhook receiver 或真实 OAuth/Claude 请求。原 `src/.data` 文件未用于测试，未修改其历史账号。测试用临时状态、JWT 和 OAuth 密钥已定向删除，非敏感命令日志保存在 `/tmp/gateway-launcher-start.log`、`/tmp/gateway-launcher-second-start.log`、`/tmp/gateway-launcher-restart.log` 和 `/tmp/gateway-launcher-final-start.log`。

此次验证证明启动/停止、HTTP 代理和认证可用，不声称验证了真实远程终端 WebSocket 或未启动的中间件。
