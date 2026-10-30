# 主机与 Docker 指标 TypeScript 迁移

实际实现移入 `server/src/domain/host-metrics.ts`，采集契约为 `host-metrics-contracts.ts`。原 `server/compat/backend/host-metrics.mjs` 仅导出构建结果，声明文件直接导出源类型。界面、接口字段、权限、指标计算与启停规则没有修改。

保留 Linux `/proc`、macOS `netstat/sysctl`、CPU与网络/磁盘增量、未知值 `null`、主机/容器指标范围提示、两小时历史、1000ms缓存有效期及身份/范围校验。Docker CLI 与只读 Engine HTTP API 的认证、命令参数、CPU/内存计算、停止容器和部分失败状态不变。网络质量探测仍按原配置执行，traceroute保持默认关闭及后台采集行为。

冻结原实现：`server/test/fixtures/host-metrics-before-typescript.json`。差分测试仅替换模块依赖和时钟以提供确定的系统样本；业务逻辑保持原样。新增8项测试覆盖 Linux/macOS完整采集、异常与历史、缓存命中及故障、Docker CLI与真实loopback HTTP API、ping/traceroute解析与命令契约，另对编译后实现执行本机实际采样。测试没有启动Docker或访问外部探测目标。

验证：

```sh
npm --prefix server run build
node --test server/test/host-metrics-migration.test.mjs src/test/system-monitor-api.test.mjs server/test/transport-migration.test.mjs src/test/curl-oauth-status.test.mjs server/test/runtime-services.test.mjs
```

严格TypeScript构建通过；上述 **29/29测试通过，无跳过**。
