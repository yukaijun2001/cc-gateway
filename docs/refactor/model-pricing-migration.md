# 模型定价页原地迁移

日期：2026-10-30。

迁移 `Jte/KT/S6/WT` 四个活动声明到 `src/pages/model-pricing/`；页面使用实际 `invoicesResources` 请求、已迁移 React 控件，保留确认弹窗的显式类型端口。模型费率、有效日期、计费表达式、试算、Effort 能力及默认注入、待核对计费、授权中心费率禁止删除规则不变。

`src/api/invoices.ts` 的 list/preview/failures 方法仅增加可选响应类型泛型，既有 URL、HTTP 方法、JSON 序列化及默认类型不变。`baseline/frontend/migration/model-pricing-seams.mjs` 使用四个冻结 SHA256 边界替换，复用工厂 `createModelPricingPage({At})`。

验证：`node --test test/model-pricing-migration.test.mjs` **10/10 通过**。冻结旧实现和新实现比较元素树/props、HTML、表格每个单元格、状态和请求/弹窗顺序，覆盖加载/失败/空值、创建/编辑/删除、最后一条费率警告、许可来源锁定、取消确认、保存失败 busy 回收、Effort 启停/顺序/默认回退、表达式 JSON 与成本结果、待核对失败 trace_id 映射及关闭。没有改 HTML、CSS 和业务规则。
