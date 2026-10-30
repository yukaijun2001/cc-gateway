# 出口代理管理、测试任务与 Kibana 适配迁移

实际实现移入 `server/src/domain/outbound-proxies.ts`、`proxy-test-runs.ts`、`kibana-adapter.ts`；代理仓储、任务和 HTTP 入口契约为 `proxy-management-contracts.ts`。原 `.mjs` 均为构建结果导出，`.d.mts` 直接引用真实源类型。

保留原行为：

- 代理文本导入、认证加密与展示脱敏、编辑时保留已有凭据、绑定数量限制、供应商可见/可写边界、分页过滤、授权列表、批量删除的原子性及归档/重新分配账号逻辑。
- 测试任务选择范围、每个所有者仅一个活动任务、并发上限50、失败后2000ms重试、取消等待当前检测且不重试、持久化任务恢复、所有计数和原响应字段。
- 质量测试30%熔断阈值、十分钟冷却和成功后的冷却恢复；没有改变探测请求、阈值和真实测量方式。
- Kibana上游配置、状态探测、Basic/API Key认证、网关cookie和认证头隔离、iframe CSP、二进制响应及重定向路径重写。

冻结基线为 `server/test/fixtures/proxy-management-before-typescript.json`。新增12项差分/集成测试使用同一事务存储和时钟比较原实现与编译结果；另通过真实loopback HTTP验证代理健康探测、Kibana认证/状态/字节流/重定向。所有测试都未使用外部代理、Claude或云服务器，也未启动Docker。

```sh
npm --prefix server run build
node --test server/test/proxy-management-migration.test.mjs server/test/host-metrics-migration.test.mjs server/test/transport-migration.test.mjs src/test/onboarding-worker.test.mjs src/test/oauth-exchange-api.test.mjs test/extended-resource-api.test.mjs
```

严格TypeScript构建通过；上述 **61/61测试通过，无跳过**。
