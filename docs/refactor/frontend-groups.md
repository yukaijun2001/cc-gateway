# 分组管理页迁移

2026-10-30。完整分组页 `Rte`、提示条 `Lte`、倍率格式化 `W0` 已迁入 `src/pages/groups.tsx`；共用分组色板/标签/哈希算法迁入 `src/components/group-badge.tsx`。

保留原 React 元素树、class、文本、顺序及事件处理：首次加载、新建与编辑重置、0.1–10 倍率校验、一次 JSON 序列化、删除二次确认、删除中的禁用、供应商可分配异步开关、失败反馈、3500ms提示条计时与清理。保持原分组颜色算法和 `in` 检查行为；未借迁移修改边界语义。

- `test/fixtures/groups-page-before-typescript.json`：当前活动旧函数原文，SHA256和AST边界。
- `test/groups-page-migration.test.mjs`：6项差分；真实React SSR与元素属性/顺序对比；请求经真实 `createGroupsApi` 到记录传输层；状态、busy集合、请求内容、调用顺序、异常路径、延迟完成均对比冻结旧逻辑。
- `npx tsc --noEmit` 成功；6 passed，0 failed。

AST装配由共享业务页面seam接入。原片段仅作冻结基线，不再作为这8项声明的活动实现。服务器HTTP权限和关系库持久化由独立后端/容器测试验证，不把该组件测试当作上游真实调用。
