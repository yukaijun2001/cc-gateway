# 用户编辑器 TypeScript 迁移

`src/pages/admin-user-editor.tsx` 承载原 `Gte` 的完整用户编辑器，以及观察员说明、角色/权限标签、订阅额度窗口和变更预览标签字典。所有 HTML、class、文案及原业务分支保持不变。通过 `createUserEditor` 注入现有确认框和用户页展示/错误处理函数；没有委托执行原编辑器。

`src/api/users.ts` 的订阅、用量窗口和预览DTO以及 `src/api/plans.ts` 的套餐返回类型已明确；HTTP路径、方法和JSON体不变。原始请求选择、空输入校验、余额数值转换和日期转换语义保留。

`test/fixtures/user-editor-before-typescript.json` 冻结原编辑器和字典的完整声明及SHA-256。`test/user-editor-migration.test.mjs` 共7组通过，涵盖：完整界面状态与HTML、并行加载和错误、角色/权限更新、可选参数和预览、确认发放及重新加载、额度/订阅取消，以及表单输入与关闭。所有请求均由本地传输实现记录和响应，未修改实际用户数据。
