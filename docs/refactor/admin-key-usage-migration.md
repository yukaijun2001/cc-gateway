# 管理端 Key 用量页迁移

`Gre` 和 `oP/cP/uP/Ure/zre` 六段声明迁移至 `src/pages/admin-key-usage/` 的严格 TypeScript/TSX。保留原页面 HTML、CSS class、文案、表格、指标卡、分页、排序、过滤及请求时机。

- `admin-key-usage.tsx`：页面及交互；显式 `AdminKeyUsageResult` 与表格行类型。
- `admin-key-usage-helpers.ts`：原数字缩写、计费价格、时间和 Key 状态显示逻辑。
- `admin-key-usage-types.ts`：返回行、汇总和分页 DTO。
- `baseline/frontend/migration/admin-key-usage-seams.mjs`：原声明 SHA-256 校验、直接导入替换，边界变化立即失败。

接口保持 `GET /admin/usage/keys`：range/page/limit/sort/direction 固定序列化，q trim，all 状态不附加 status，自定义时间转换为 ISO。日期不完整时清除结果并显示原提示。错误保留现有结果，finally 清除忙碌状态。计费计算及权限逻辑均留在现有后端，前端迁移没有重算额度。

验证：`node --test test/admin-key-usage-migration.test.mjs` 七项冻结源码差分测试通过，覆盖完整组件树/HTML、表格单元格、格式化边界、各时间范围查询、请求/错误副作用序列、排序、过滤、刷新和分页。独立严格 TypeScript 编译通过。
