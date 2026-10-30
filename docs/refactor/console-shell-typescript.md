# 控制台框架、路由和全局弹窗 TypeScript 迁移

生产入口使用 `src/shell/console-shell.tsx`、`src/shell/navigation.ts` 和 `src/shell/dialogs.tsx`，替换原构建片段中的 20 组声明。原片段只保留为差分基线；`baseline/frontend/migration/console-shell-seams.mjs` 仅在差分测试中对每个边界校验 SHA-256。当前 `console-application.tsx` 静态导入新模块，Vite 不再拼接原片段。

保持原有 47 个路由的嵌套、权限守卫、重定向、六角色导航和 feature 开关。侧栏的移动端遮罩、关闭动作、管理/用户视角切换、主题图标和选项、退出流程、控制台名称刷新、document.title 同步均保持原实现和 className。页面组件通过延迟 getter 注入，在实际渲染时读取绑定，避免工厂初始化顺序产生 undefined 页面。

全局 alert/confirm/prompt 保持 FIFO Promise 队列、默认/自定义标签、danger、initial、ESC/Enter、输入框 Enter、遮罩取消、监听订阅快照和卸载清理。没有引入浏览器原生弹窗或更改弹窗 DOM/CSS。

验证：

- `node --test test/console-shell-migration.test.mjs`：冻结声明哈希、六角色导航矩阵、完整 DOM/属性树、主题 SVG、侧栏交互/请求/事件清理、47 路由、全局弹窗所有决策分支和差分 seam。
- `node --test test/factory-initialization.test.mjs`：工厂依赖既检查前向读取，也检查未声明引用；对测试基线组合执行作用域感知 AST free-reference 审计；实际静态生产组合另受 tsc strict 检查，覆盖页面、事件回调、getter、工厂和导出。
- `node --test test/frontend-preservation.test.mjs`：原始捕获源码、业务覆盖、文档和样式保真。

冻结基线位于 `test/fixtures/console-shell-before-typescript.json`。本次迁移不修改后端权限规则、API 路径或业务功能。
