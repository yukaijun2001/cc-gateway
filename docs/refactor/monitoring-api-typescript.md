# 监控与系统管理 API TypeScript 迁移

原1805行 `server/compat/backend/monitoring-api.mjs` 的实现已迁至 `server/src/domain/monitoring-api.ts`，HTTP上下文和存储JSON视图位于 `monitoring-contracts.ts`。旧路径仅导出构建结果；声明文件导出真实源类型。未增加接口、验证、业务规则或界面变化。

迁移覆盖指标、请求日志与详情、审核日志、Key用量、审计、告警规则/渠道/投递、Kafka设置、许可证、SMTP、主机和网络监测、缓存统计、Kibana入口、账号生命周期、网关设置与配置重载。

保持原有角色限制、状态码与响应封装、JSON错误回退、游标与查询过滤、未知值、密文持久化及公开投影、Kafka generation冲突与SASL校验、日志汇总与百分位、告警pending/firing/ack/recovery状态、发送失败重试和保存的渠道配置快照。Array.map调用规范化函数时原先传入的index参数也原样保留，未借迁移修订行为。

冻结基线：`server/test/fixtures/monitoring-api-before-typescript.json`。新增10项差分/集成测试逐项比较原实现与编译结果，含真实loopback HTTP的Webhook、Kafka REST记录确认以及监控HTTP请求/响应。SMTP和许可证边界采用可观察调用验证；其底层实际适配器另有现有测试。

验证：

```sh
npm --prefix server run build
node --test server/test/monitoring-api-migration.test.mjs server/test/proxy-management-migration.test.mjs server/test/host-metrics-migration.test.mjs server/test/runtime-utilities-migration.test.mjs server/test/license-service-migration.test.mjs src/test/system-monitor-api.test.mjs server/test/http-routes-differential.test.mjs
```

严格TypeScript全量构建通过；关联回归 **57/57通过，无跳过**。本批未启动Docker、未修改云服务器、未访问真实外部业务服务。
