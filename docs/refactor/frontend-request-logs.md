# 用户请求日志页 TypeScript 迁移

2026-10-30。完整用户日志页、行展开详情、请求/响应/缓存用量/流诊断、状态badge及格式化函数，共11个冻结声明，迁入 `src/pages/request-logs.tsx`；DTO在 `request-log-types.ts`。`src/api/personal.ts` 的 logs 返回类型收敛为原接口形状，未改请求URL、查询字符串、响应对象或校验行为。

保留：客户端列表两种响应形状、客户端/blocked筛选、cursor_at/cursor_id翻页、append/reset时机、行展开、流中断/取消/错误状态优先级、缓存读写计数、原有异常传播和finally清理。CSS/文案/React元素顺序及DOM不变。

`test/request-logs-migration.test.mjs` 6项冻结差分通过，包括：React SSR、展开/加载/空数据、所有诊断区、请求次序与原始查询编码、失败/延迟状态、客户端列表异常、边界格式化。另 `npx tsc --noEmit` 通过。未新增依赖或隐式绕过类型检查；从API收到的数据没有额外转换。
