# 基础传输实现的 TypeScript 迁移

实际实现位于 `server/src/domain/http-connect-agent.ts`、`curl-fetch.ts`、`proxy-transport.ts`。原 `server/compat/backend/*.mjs` 为兼容导出；对应 `.d.mts` 直接导出 TypeScript 源接口。没有复制第二份生产实现，也未修改现有代理/TLS选择或业务规则。

- CONNECT agent 保留 LF/CRLF 响应解析、认证头、拒绝正文、16 KiB 首部上限、超时及 TLS 参数。
- curl 保留 HTTP/1.1/HTTP2、压缩、请求头过滤、响应头中 CONNECT/1xx 跳过、正文流、取消和失败退出语义。授权值和代理凭据继续写入 0600 文件/0700 临时目录，未进入进程参数。
- uTLS 保留所有配置键、TLS数组、header order、CA文件、Go工具默认路径及 stdin/stdout 协议；Go实现没有改动。
- HTTP/HTTPS/SOCKS agent 沿用 `src/package.json` 的原有版本，经该工作区解析，不新增或安装重复运行时依赖。
- 标准代理环境/NO_PROXY、私网直连、8 MiB代理响应上限、直连手动redirect、网络质量探测与错误分类保持原行为。

冻结基线为 `server/test/fixtures/transport-before-typescript.json`。新增 `server/test/transport-migration.test.mjs` 的7个测试覆盖真实loopback直连HTTP、认证forward代理、SOCKS5、LF/CRLF CONNECT+TLS、curl压缩/HEAD/截断/取消、进程参数和权限/清理、实际编译运行的vendored Go uTLS与本地受信任HTTPS、代理质量的三次网络请求和失败短路。测试基线仅改导入解析位置，不改逻辑。

验证：

```sh
npm --prefix server run build
node --test server/test/transport-migration.test.mjs src/test/curl-oauth-status.test.mjs server/test/runtime-services.test.mjs
```

传输相关测试 **17/17通过，无跳过**。Go测试需要本地 `go`、`openssl` 和 `curl`；所有目标为临时loopback服务，没有访问真实Claude/OAuth或代理服务，没有启动Docker。本批工作没有变更云服务器。
