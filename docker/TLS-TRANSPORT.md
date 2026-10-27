# TLS 传输与实测边界

## 选择传输

容器镜像内置 `/usr/local/bin/gateway-utls`，基于 Go 1.24 / uTLS 1.8.1。

```dotenv
# 默认使用按账号 CC 模板绑定的 TLS profile 实际构建 ClientHello
CLAUDE_UPSTREAM_TRANSPORT=utls
# 普通 curl 作为显式回退，但不会应用自定义 JA3/JA4 profile
# CLAUDE_UPSTREAM_TRANSPORT=curl
UTLS_TRANSPORT_BIN=/usr/local/bin/gateway-utls
```

上述是 **Compose 部署默认值**。直接执行源码且未设置环境时，Native Gateway 与独立 worker 的代码默认仍为 `curl`，须显式设置 `utls` 并提供 helper 路径才应用 profile。OAuth token 刷新采用独立的 `OAUTH_HTTP_TRANSPORT`，Compose 默认 `curl`；不能把 OAuth 刷新握手也算成这里的 uTLS 指纹证据。

变更环境后重建 Gateway 和 runtime controller；独立账号 worker 也需要按相同传输选择重新创建。
模板有 `tls_profile_id` 时选绑定配置，否则选默认配置。没有 TLS 配置时返回明确错误，
不会静默假装已经应用指纹。`tls-sidecar` 的 health/fingerprint 是配置展示，不是抓包证据。

本地直接运行可从 `docker/tls-transport/` 执行：

```sh
go build -mod=vendor -o /tmp/gateway-utls .
export UTLS_TRANSPORT_BIN=/tmp/gateway-utls
export CLAUDE_UPSTREAM_TRANSPORT=utls
```

Go modules 已 vendor；构建 helper 不依赖实时下载 Go modules。Docker 多阶段构建按 `TARGETARCH` 编译 Linux helper，不把本机 macOS 二进制打进镜像。云上架构、内核和上游接受情况仍需独立验证。

## 支持范围

- HTTPS 上游、HTTP/1.1 请求与 JSON/SSE 流式响应；当前不支持 HTTP/2 或 HTTP/3，
  profile 声明 `h2` 等 ALPN 时明确失败，而不是协商后继续错误地发送 HTTP/1.1。
- 自定义 cipher suites、extensions 顺序、supported groups、point formats、signature
  algorithms、supported versions、key shares 和 PSK modes。
- 支持的扩展 ID：0、5、10、11、13、16、18、23、35、43、45、51、65281。
  未支持的扩展会报错；不保证任意 YAML 或 GREASE 配置都能复现。
- HTTP/HTTPS CONNECT 代理、SOCKS5/SOCKS5h；SOCKS4/4a 明确不支持。
  CONNECT 代理认证走真实连接，407 会报告为 `proxy_connect_http_407`。
- 默认校验证书；私有 CA 可用 `UTLS_CA_PEM_FILE` 指向容器内已挂载的 PEM 文件。
  普通部署不应关闭证书校验。上游不写端口时实际连接 443。
- 传输 helper 所需 Token、代理密码和 TLS 配置经过请求级私有临时文件（目录0700/文件0600），
  不出现在进程命令行参数中；响应完成/失败/取消后删除。请求体通过 stdin 传入。
  账号 worker 的 `/tmp` 是独立 tmpfs；Native 模式使用本机临时目录。此处不改变账号配置本身的加密持久化。
- 用户 YAML 中扩展45未给 PSK modes，helper 使用 TLS 1.3 `psk_dhe_ke=1`；这是明确默认值，
  不是对缺失抓包字段的“已验证恢复”。

## 已执行的验证

在项目根目录：

```sh
node src/tests/backend/utls-fetch.test.mjs
node src/tests/backend/curl-fetch.test.mjs
node src/tests/backend/claude-gateway.test.mjs
(cd docker/tls-transport && go test -v ./...)
```

`utls-fetch.test.mjs` 会编译实际 helper，通过本地可信 HTTPS fixture 和认证 CONNECT 代理
测试 JSON、SSE、204、默认443、证书失败、代理407、ALPN拒绝、取消与临时凭据清理。
同时对 uTLS 和 curl 实测 Content-Length 截断、chunked SSE 中途断连：已收到响应头也必须
在读取 body 时报告失败，不能把子进程非零退出转换成成功 EOF。
这是本地真实网络测试，不代表已经通过 Anthropic 生产端或生产出口代理验收。

`docker/tests/account-runtime-inference-live.test.mjs` 还连续两次通过了隔离Docker环境的真实
controller→账号worker→uTLS→临时可信CA HTTPS链路：JSON/增量SSE/count_tokens、usage/cache
字段透传、429、请求头隔离、截断拒绝和取消，并在连接线上得到下表相同指纹。
该HTTPS服务是显式本地fixture，不是Claude端点；测试token、usage数字不代表生产账号或实际模型用量。
该测试已纳入 `npm --prefix src run verify:runtime:docker`，需要可用的验证Docker daemon。

Go 测试捕获实际网络上的 ClientHello 并解析，得到：

| 项目 | 实测结果 |
| --- | --- |
| JA3 | `1523504b38f0fae0d881d4b6554aac1b`（与输入一致） |
| 标准 JA4 | `t13d1713h1_5b57614c22b0_6a3d802a7139` |
| ALPN | `http/1.1` |
| Key share | X25519MLKEM768=1216字节，X25519=32字节 |

用户输入的 `t13d1713h1_5b57614c22b0_92b258c289ac_6d6fc2fdd15f` 是四段形式。
[FoxIO JA4 规范](https://github.com/FoxIO-LLC/ja4/blob/main/technical_details/JA4.md)
定义三段：最后一段对扩展列表与签名算法列表一起 SHA-256，而不是分别散列成两段。
输入原值保留为配置元数据，不能把它宣称为标准 JA4 的抓包匹配结果。
测试输出的总捕获字节数是整条连接读取的字节数，不是 YAML 所称的 ClientHello
1496字节长度；目前没有声称恢复随机字段、session ID 或整包逐字节一致。

生产推理、额度与通知服务必须使用对应真实环境分别验收；TLS profile 与指纹匹配本身不保证 OAuth Token 有效或服务端接受请求。本轮真实账号 token refresh 返回 HTTP 403，未取得真实推理成功证据；出口代理按本轮要求不处理。
