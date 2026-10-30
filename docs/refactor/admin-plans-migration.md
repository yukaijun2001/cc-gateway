# 套餐、订阅与价格容器原地迁移

日期：2026-10-30。

迁移 `Wte/qT/qv/Kv/Wv/Yte/Vte/Xte/Qte` 九个活动声明到 `src/pages/admin-plans/`，分别负责套餐管理、手动授予/撤销订阅、调余额、套餐/定价/订阅标签容器，以及限额转换和状态展示。工厂 `createAdminPlansPages({At,Components:{Jte}})` 复用已迁定价页面，DOM/CSS、确认弹窗、API DTO、推荐替换、额度计算、授权行为不变。

`src/api/plans.ts` 的列表与订阅列表仅增加可选响应泛型。请求仍调用已迁的 plans/users 资源客户端。

验证：`node --test test/admin-plans-migration.test.mjs` **11/11 通过**。冻结旧代码与新代码对比树/HTML、所有表格单元格、状态和请求/弹窗顺序。覆盖共享默认对象、限额精度/不限与状态、加载/错误/空数据、pool/quota字段和数值默认值、推荐替换/拒绝、创建/编辑/删除/启停、可选余额/到期授予、正负调账与0/非数字拒绝、撤销确认、失败busy恢复、字段回调和标签切换。
