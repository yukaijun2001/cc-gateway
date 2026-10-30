# 授权中心同步模型编辑弹窗迁移

`kne`、`jP`、`Sne` 已迁移到 `src/pages/license-models/` 的严格 TypeScript/TSX。保留原有 DOM、className、文案、价格字段、Effort 能力、同步来源提示、保存与热加载顺序。`baseline/frontend/source/parts/` 原始代码仅作为冻结来源，不再承担该模块运行实现。

- `license-models.tsx`：同步模型列表、编辑器、启停、价格编辑、Effort 选择和默认值处理。
- `license-model-helpers.ts`：有序 Effort 集合与原始模型转表单值。
- `license-model-types.ts`：模型、草稿和弹窗参数 DTO。
- `baseline/frontend/migration/license-models-seams.mjs`：校验三段原声明 SHA-256 后替换为类型化实现；声明缺失或内容漂移立即失败。

HTTP 仍为 `GET /admin/invoices/model-pricing?source=license` 和 `PATCH /admin/invoices/model-pricing/:id`。保存沿用原先的数字转换和缺省字段处理，成功后清除编辑状态，再刷新授权中心来源列表；失败保留草稿并解除忙碌状态。未更改授权来源优先级、计费表达式或热加载后端行为。

验证：`node --test test/license-models-migration.test.mjs`，8 项冻结源码差分测试通过。覆盖列表/编辑弹窗完整 React 树与 HTML、各表格单元格、revision、空值/错误/加载状态、打开时加载、保存阻止关闭、Effort 校验和回退、PATCH 数字序列化、成功/失败副作用顺序与所有价格输入。独立严格 TypeScript 编译通过。
