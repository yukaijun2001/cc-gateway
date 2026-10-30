# 管理总览 TypeScript 迁移

2026-10-30。`admin-overview.tsx` 完整迁移 `_J` 身份隔离路由与 `yJ` 页面；`admin-overview-components.tsx` 迁移 KPI、图表、Top 榜单及数字/时间/颜色 helpers。10 个活动源码声明冻结在 `test/fixtures/admin-overview-before-typescript.json`。

保留原按 `slice:granularity` 缓存报告、身份改变触发 key 重挂载、异步取消、旧数据保留、错误消息兼容、刷新与切片/粒度选择。保留本地覆盖版 KPI 的第三行：真实计费金额、平均倍率、缓存命中率；不能只迁移原始归档版的前两行。`monitoring.overview` 仅补 DTO 返回类型。

发现并修复一个原活动源码缺陷：`baseline/frontend/source/local-overrides/140-fJ.js` 替换整个原片时漏掉 `AA` 颜色常量，`mJ` 仍引用它，活动 AST 无此定义。非空系统趋势调用会抛 `ReferenceError: AA is not defined`。本次将 `baseline/frontend/source/parts/140-fJ.js` 的原六色数组恢复到 typed 模块；原常量单独冻结在 `admin-overview-colors-before-override.json`，测试明确验证旧缺陷和修复，没有把修复伪装为旧逻辑完全一致。

`node --test test/admin-overview-migration.test.mjs` 6/6 通过：六角色/null身份路由 key，初始/错误/旧缓存/刷新 DOM，查询编码、缓存合并、取消和异常消息，三行 KPI，图表重复桶最后值覆盖与稀疏补零，榜单行 key、列 renderer 及颜色恢复。TS 编译检查此批文件无错误；同轮账户池迁移仍在进行，需以最终整体编译为准。

接线注意：`vJ` 原声明同时包含 `BJ`，须额外导入 `adminOverviewGranularities as BJ`；`AA` 在活动源码无声明，`mJ` 已迁移为直接使用 typed 颜色常量。
