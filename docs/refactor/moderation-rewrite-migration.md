# 请求审核与系统规则编辑 TypeScript 迁移

日期：2026-10-30。`inbound-moderation`、`console-system-rewrite` 实现已迁到 `server/src/domain/`，旧路径为转出。`moderation-contracts.ts` 明确分类规则、输入/响应和仓储接口。没有改变审核策略或规则编辑算法。

- 分类及默认值、阈值/flagged判断、工具和搜索内容上下文、停用/空输入的跳过语义保持。
- 请求内容/headers/timeout、失效响应、日志开关、Kafka事件及故障隔离保持。
- JSON-lines规则校验顺序/错误/长度/数量限制，append去重和原选项对象保留行为保持。
- 原文冻结fixture与迁移版双执行；`server/test/moderation-rewrite-migration.test.mjs` 5/5通过，含真实本地HTTP传输，未请求外部审核服务。
- 严格编译通过，无新增依赖。全套与容器验收见STATUS。
