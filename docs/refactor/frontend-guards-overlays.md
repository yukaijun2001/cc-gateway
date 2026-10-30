# 控制台权限、路由守卫和弹层迁移

本批把 14 个权限判定、8 个路由守卫和 3 个有状态弹层组件迁入 strict TypeScript/TSX：

- `src/permissions/console-access.ts`：角色/权限/账号策略判定。
- `src/pages/route-guards.tsx`：登录、访客、超管、供应商管理、账号池、后台、账号操作、用户控制台八种守卫。
- `src/components/console-overlays.tsx`：Modal、Drawer、Tooltip。

从活动装配中移除 **25 个函数声明、7,578 字符**，通过同名 import 接回原路由与页面。原源码片段不改，路由树、不相关调用、CSS和文字保持逐字节不变。边界由 `baseline/frontend/migration/guards-overlays-catalog.mjs` 的摘要与 AST 唯一声明定位保护。

权限逻辑没有重新设计：保留 `admin`、`vendor/admin`、`vendor/agent`、`vendor/standard`、`account_viewer`、`user` 的原分支，原布尔严格比较、权限 includes 行为与缺失 user 行为不变。控制台守卫仍只是前端导航控制，不替代后端授权。

Modal 保留 createPortal(document.body)、遮罩关闭、Escape capture=true、preventDefault/stopPropagation、原 body overflow 保存与恢复；Drawer 保留关闭后的 DOM、aria-hidden/inert、宽度字符串、普通 keydown 监听；Tooltip 保留非 React element 原对象透传及鼠标进入/离开状态。

验证于 2026-10-30：

```sh
node --test test/guards-overlays-migration.test.mjs
# 6 passed, 0 failed
npm test
# 62 passed, 0 failed
npm run build
# strict TypeScript, Vite, freshness and CSS proof passed
```

六组新增测试包括精确迁移边界、漂移拒绝、六角色及异常字段矩阵、完整 React/SSR DOM、事件传播顺序、监听器身份/cleanup、滚动还原、portal 目标和 tooltip 透传身份。

CSS 产物仍为 `style-C6SLSmbP.css`，1,719 个声明和 58 个 `@property` 不变；本批 JS 为 `index-MZ0wpMP9.js`。输入摘要增加 `src/permissions`。没有新增依赖、禁用 TypeScript 检查或 broad any。真实服务器各角色的端到端验收仍需单独执行。
