# 供应商详情页原地迁移

日期：2026-10-30。

`bbe` 迁入 `src/pages/vendors/vendor-detail.tsx`，保持 GET 资源、原 DOM/CSS、供应商信息/历史创建/用量组件、返回列表与查看用量携带原筛选分页选择、加载错误和过期响应抑制行为。`vendor-detail-types.ts` 给供应商 DTO 与共享组件/路由/格式化 helper 提供明确类型。

`createVendorDetailPage({Components:{dx,ck},B4,_4,my,ybe,Kw})` 复用已有模块；`src/api/vendors.ts` 的 `getById` 只增加可选响应泛型。

`node --test test/vendor-detail-migration.test.mjs`：**4/4 通过**。冻结哈希边界、加载/错误/完整/缺失可选值的树与 HTML、GET 路径、缺失 ID、卸载后响应忽略，以及两个导航操作保留搜索分页和勾选值均覆盖。
