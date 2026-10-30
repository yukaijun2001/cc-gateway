# 用户与客户端页面 TypeScript 迁移

2026-10-30。`src/pages/admin-users.tsx` 承接原 `Kte` 页面、`zte` 用户行、`qte` 提示、`GT` 页大小及七个用户展示/错误/日期 helper。原 HTML 结构、class、文案、权限分支、50 条分页、API URL/请求体、确认框和错误顺序保持不变。

原 `Gte` 用户编辑弹窗仍由现有实现提供，使用 `UserEditorProps` 类型化端口接入；原角色/权限字典和全局确认框实例也保留。factory 只负责注入这些依赖，不包含动态代码求值，不复制旧 JS 实现。编辑弹窗后续已完成 TSX 迁移并接入静态入口，见 `user-editor-typescript.md`。

独立基线位于 `test/fixtures/users-page-before-typescript.json`，冻结迁移前活动源码中的 11 个声明及 SHA-256，不从新实现生成期望值。

验证：

- `node_modules/.bin/tsc --noEmit` 通过。
- `node --test test/users-page-migration.test.mjs`：7/7 通过。
- 检查初始/加载/空列表/分页和搜索，组列表并发加载及缺省/异常；用户封禁、解封，client 通过、驳回、停用、启用、组绑定的真实资源层请求；确认取消、进行中、错误回调和 alert、finally；编辑弹窗 prop 身份、展开/收起；toast 3500ms 计时及清理；全部 badge、日期格式及错误 helper。
- 同时比对 React 元素结构/属性/class/keys 和 HTML；资源请求使用项目现有 typed API 实现，网络响应受控，不访问云端或第三方上游。
