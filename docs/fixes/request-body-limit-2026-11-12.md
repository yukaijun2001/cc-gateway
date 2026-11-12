# “Request too large (max 32MB)” 排查与修复（2026-11-12）

## 原因

- 这条提示由 Claude Code 客户端生成，不来自 Anthropic 或网关。Claude Code 2.1.321 对任何 HTTP 413 都显示这条提示，其中 “32MB” 是写死的常量 `wkt=33554432`，与实际拒绝方的上限无关。
- 实际拒绝方是网关。`claude-gateway.ts` 的入站上限默认是 `MAX_BODY_BYTES = 2 MiB`，部署配置里没有设置 `CLAUDE_MAX_BODY_BYTES`。nginx 已经允许 32 MB，所以请求能通过 nginx，最后被网关拦下。一张截图的 base64 通常有 1 MB 左右，在对话里贴两三张图就会触发。
- 这类 413 发生在读取请求体阶段，比写请求日志更早，所以控制台里查不到记录。
- Docker 推理后端的 controller 和 worker 还有一个 10 MiB 上限。如果只放宽网关上限，10 到 32 MiB 的请求会在这里收到 413。网关把它当作上游错误转发，客户端看到的是同样的提示，同时还会给账号记一次错误。

## 修复

- 新增 `server/src/domain/request-body-limit.ts`：`MESSAGES_BODY_LIMIT_BYTES = 32 MiB`，与 Anthropic Messages API 一致。网关默认使用这个值。`CLAUDE_MAX_BODY_BYTES` 只能调低，不能调到 32 MiB 以上。
- Docker controller 和 worker 改用 `RUNTIME_BODY_LIMIT_BYTES = 32 MiB + 1 MiB`。转发给它们的是改写后的请求体，CC 模板会让它比原请求略大（约 65 KB）。多留的余量保证网关已接受的请求不会被运行时误拦，最终由上游判定大小是否超限。
- 网关拦下的 413 现在会写入请求日志：`status=blocked`、`block_source=gw`、`block_reason=request_too_large`，并带上 trace_id。请求体没有解析，详情里只记录实际收到的字节数和上限。返回给客户端的 `error.type` 仍是 `request_too_large`，消息中写明网关上限和收到的大小。
- 未修改：uTLS Go 传输（`docker/tls-transport/main.go`）对出站体的上限保持 32 MiB，与上游一致。

## 验证

- 修改前在本地复现：2.08 MiB 和 3.13 MiB 的请求都被网关直接返回 413，并且没有写请求日志。
- 新增 `server/test/request-body-limit.test.mjs`（测试文件按项目约定由 Git 忽略），共 5 项：
  - 3、12、30 MiB 的图片对话能到达上游。
  - 33 MiB 的请求被拒绝，返回 413，写入日志，并且不占用账号。
  - 环境变量能调低上限，但不能调高到 32 MiB 以上。
  - 真实启动 worker 进程验证：20 MiB 和 32.5 MiB 能通过大小检查，超过运行时上限返回 413。
- `claude-gateway-migration` 中固定 2 MiB 旧行为的差分用例已更新为新语义。
- 完整服务端回归：失败集合与修改前相同，均为既有的环境类失败。按仓库目录结构运行时，worker、controller 的真实 HTTP 用例也全部通过。
