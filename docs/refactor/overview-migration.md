# 用户总览页面 TypeScript 迁移

2026-10-30。`src/pages/overview.tsx` 完整承接 `uW`；`overview-helpers.tsx` 承接模型趋势聚合 `NA`、排行 `hA`、报告新鲜度 `Ok`、时间/数字/颜色 helper 及窗口/颜色常量。复用已经迁移的 WalletSummary、MetricGrid、SegmentedControl、StackedUsageChart、ConsoleTable/Badge，没有改变原 class、DOM、文案或统计口径。

`overview-types.ts` 描述现有 `/me/dashboard?window=...` DTO，`personal.ts` 仅补充返回类型；未修改请求或规范化服务器数据。页面保留旧请求取消标记、出错时显示上次结果、刷新按钮、窗口切换和 Top 客户端/模型的请求数或 token 指标切换。趋势聚合继续按原规则求和、稳定排序取六个模型、补零。

独立基线：`test/fixtures/overview-before-typescript.json`，8 个迁移前活动声明及 SHA-256；`oW` 与 `SA` 同属一个原声明，迁移接线需同时导入 `dashboardWindows` 和 `dashboardColors`。

验证：`node --test test/overview-migration.test.mjs` 6/6 通过。覆盖加载/空/错误/旧报告/未知窗口与全部 JSX 属性，订阅与充值导航，API 请求路径，成功/异常/取消后的状态和 finally，图表 formatter、Top 指标、拦截列表列 renderer，重复桶、负值、零值、稀疏趋势、排序取前六，排名宽度和报告时间。共享组件完整属性被比较，共享组件内部渲染由各自迁移测试覆盖。网络响应受控，无云端或真实上游访问。
