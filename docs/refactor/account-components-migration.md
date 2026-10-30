# 账号池卡片与展示组件 TypeScript 迁移

2026-10-30。`src/pages/accounts/account-components.tsx` 迁移完整 Tee 账号卡片、模型额度、汇总、时间窗口、恢复标记、头像、提供商/Docker 图标与角标、Slots/CC运行状态、RPM/TPM、指标和字段组件。`account-display-helpers.ts` 保留原展示规则与全部 SVG path；共享排序/状态/金额等复用 `account-helpers.ts`。

30 个活动源码声明冻结在 `test/fixtures/account-components-before-typescript.json`，其中 `eF` 原声明同时含 `TV` Docker path，集成需额外导入 `dockerArtworkPath as TV`。所有组件直接导出，无 factory、旧函数求值或业务复制旁路。原选择/点击/重新授权 callback、selection stopPropagation、所有 class/DOM、模型 usage 与 5h/7d/30d、冷却/OAT提示、policy 隐藏下 Slots 展示语义不变。

`node --test test/account-components-migration.test.mjs` 7/7 通过；此批 TS 文件编译无错误；账号池其余页面后续也已迁移并接入静态生产组合，最新全套结果见 `STATUS.md`。差分使用冻结旧实现及独立旧 helper 源码，覆盖多提供商、API Key/OAuth、native/Docker、停用/撤销/身份验证、分组、限额/代理/冷却、缺省与真实额度、恢复/重置时刻和全部指标阈值；比对完整元素 props 和递归展开 HTML。没有远端访问。
