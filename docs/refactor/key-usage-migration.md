# 公开令牌用量页原地迁移

日期：2026-10-30。

## 范围

- `src/pages/key-usage/key-usage.tsx`：公开 `/key-usage` 页，保留原页面 DOM、className、内联样式、文案、状态顺序及所有用户操作。
- `src/pages/key-usage/key-usage-helpers.ts`：公开页的 21 个相关声明，保留时间筛选、游标、429 倒计时、数值格式化、缓存计价及倍率公式。`zK` 同一声明内还有 `GK/Zh`，完整迁移。
- `src/pages/key-usage/key-usage-types.ts`：客户端摘要、三个统计窗口、公开时间桶、日志游标、请求与响应 DTO 以及图表组件端口。
- `src/api/public-key-usage.ts`：三个真实匿名 POST 请求的类型化资源客户端，路径仍为 `/api/public/key-usage`、`/timeline`、`/logs`。API key 仍只在请求 JSON 的 `token` 内，不增加控制台会话 Authorization，不触发控制台 401 刷新。页面继续区分精确 200、404、429、其它状态以及网络/JSON 错误。
- `baseline/frontend/migration/key-usage-catalog.mjs` / `baseline/frontend/migration/key-usage-seams.mjs`：冻结当前生效源码的 22 个声明；构建接缝校验 SHA256 后替换，原有共享 helper 别名继续可用。已迁移的 usage 时间 helper、locale、按钮/表单/图表组件直接复用。

## 行为验证

`node --test test/key-usage-migration.test.mjs`：**11/11 通过**。

差分测试同时执行冻结旧代码和 TypeScript 新代码，比较完整元素树/props、静态 HTML、状态与副作用序列，并覆盖：

- 中英文、初始查询、隐藏/显示令牌、加载、错误、空数据、完整仪表盘和明细展开。
- API 路径、方法、JSON 请求体、原始响应身份、无额外认证头、网络错误传播。
- 时间范围反向交换、单点时间、末端加 1 秒、模型/游标筛选与 50 条分页。
- 5h/7d/total 窗口展示、无限额度、缓存写 5m/1h 成本、显式与推导倍率、不合法数值回退。
- 成功查询、404/429/其它状态、无效 JSON、离线、429 倒计时、计时器停止及卸载清理。
- 时间线和日志副作用、结果缺字段、翻页追加/失败保留、刷新顺序及 429 后阻止继续请求。
- 按模型汇总、选中模型的 token 分类、图表排序、筛选、时间搜索、重置、重新查询。
- CSV 字段顺序、精度、文件名及 Object URL 回收，保持原有导出行为。

本模块严格 TypeScript 检查无新增错误；整项目类型检查与最终 Docker 构建在各并行模块接入后统一执行。上述差分测试不访问真实上游和云服务器。
