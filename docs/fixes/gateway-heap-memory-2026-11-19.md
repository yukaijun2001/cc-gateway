# Gateway 堆内存耗尽与间歇性 502

## 诊断

Node.js 22.22.3 在原 768 MiB 容器内选择的堆上限约为 396 MiB。运行日志出现 `Reached heap limit` / `JavaScript heap out of memory`，进程退出后由 Docker 重启。nginx 在后端退出期间记录 `Connection reset by peer`、`Connection refused`，向管理接口与推理请求返回 502。Node 自身因堆限制退出时，Docker 的 `OOMKilled` 可以仍为 false。

PostgreSQL 事务同时保留全部业务记录的原始快照和工作副本。原实现还在事务开始和提交的 schema 校验各完整复制一次，历史记录增长后会与后台统计、控制台快照和并发请求争用堆内存。此处属于内存峰值放大，现有证据不足以认定存在持续泄漏。

## 修复

- Gateway 默认容器限制改为 3 GiB，使用 `NODE_OPTIONS=--max-old-space-size=2048` 明确设置 Node 老生代堆上限，保留堆外 Buffer 等资源空间。
- 配置项为 `GATEWAY_MEMORY_LIMIT` 和 `GATEWAY_NODE_HEAP_MB`；旧 `.env` 缺失时使用新默认值，部署包装脚本按持久化配置读取。
- 配置仅作用于 Gateway，不传给 TLS Sidecar、runtime controller 或按需账号 Worker。
- `migrateState` 默认仍复制调用方对象。PostgreSQL 事务对自己独占的原始查询结果和工作副本选择原地校验，每次事务仅完整复制一次工作副本；写锁、回滚和返回值隔离不变。
- 保留日志、用量、计费记录及请求详情，不通过清空数据恢复服务。

## 验证

- 修改前通过真实 PostgreSQL 事务记录到 3 次完整状态复制，修改后为 1 次。
- 10,000 条历史记录下验证修改提交、回滚、返回值隔离和记录数量。
- 真实 PostgreSQL 六角色 HTTP 生命周期、非流式/流式请求计费、跨实例会话/并发、写队列连接隔离均通过。
- schema 默认迁移、JSON 存储、权限与部署监控专项回归通过。
- Compose 展开确认 Gateway 的 3 GiB 限制和 2048 MiB 老生代设置，其余服务不继承该 Node 设置。

完整 Docker 重新构建并重新创建 Gateway 后配置与事务优化才同时生效。进程启动后的实际 `heap_size_limit` 会略大于老生代配置值，因为还包含其他 V8 堆空间。需要结合重启次数、内存曲线和真实请求观察持续稳定性，不能仅凭健康检查判定整个推理链路通过。
