# 用量页面原地 TypeScript 迁移

日期：2026-10-30。只迁移源码与类型边界，不改变 API、计费规则或 HTML/CSS。

## 实现

- `src/pages/usage/usage.tsx`：原 `IK` 页面，使用真实 clients、vendors、personal 资源 API；保留全部状态、筛选、分页、图表与 CSV。
- `src/pages/usage/usage-helpers.ts`：26 个原声明（含一个三常量声明）迁为类型检查的 helper；UTC+8 范围、时间反转、上界包含秒、缓存 1h/5m 价格、显式/推算倍率、未舍入计费基数保持不变。
- `src/pages/usage/usage-types.ts`：接口 DTO、图表与供应商选择器的显式端口。
- `baseline/frontend/migration/usage-{catalog,seams}.mjs`：27 个活动声明 SHA256 校验并只替换已确认边界。
- `baseline/frontend/migration/preserved-console.mjs`：启用 usage 阶段；创建账号阶段改为承接 authentication 阶段，避免丢弃此前代理/认证迁移。
- personal usage/logs 与 vendors list 的泛型只是 TypeScript 返回 DTO，不改变请求内容或运行时行为。

## 验证

`node --test test/usage-migration.test.mjs`：**11/11 通过**。覆盖：

1. 冻结声明与 production 装配链，代理和认证 stages 仍保留。
2. UTC+8、闰日/非法日期、双端点顺序、游标、URL 编码与包含上界。
3. 缓存读取/写入、1h 价格回退、倍率与未舍入费用数值。
4. 六角色在加载/空/错误/已有数据/展开计费行下，完整元素树与静态 HTML 差分。
5. 图表按时间/模型排序、同桶聚合、分 Token 系列、总费用。
6. 客户端响应形状、已删除标签、供应商可见范围、供应商桶客户端合并。
7. 用量请求成功/失败/过时请求清理；明细首次请求、追加分页与错误保留规则。
8. 时间窗口、过滤、搜索/回车/重置、展开折叠、加载更多回调。
9. 已加载行 CSV、引号换行转义、六位费用精度、超管专属路由字段、URL revoke。

已有 seam 测试显式关闭新增 usage stage，确保仍验证各自独立边界；整个保留测试加入 usage 的冻结声明列表。对应集成回归 **58/58 通过**，日志 `/tmp/core-usage-integration.log`。

历史验证时执行全局 `npx tsc --noEmit` 曾被同期 `src/pages/system/system-page.tsx` 的未完成类型修复阻塞，usage 本身没有诊断；因此当时 `npm run build` 尚未执行。后续所有类型错误已修复，静态生产入口的全局构建/全套测试已通过，最新结果见 `STATUS.md`。本记录不代表云服务器部署或真实上游授权/推理验收。
