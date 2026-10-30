# Docker 容器控制台 TypeScript 迁移

`src/pages/accounts/docker-console-panels.tsx` 完整承载原容器控制台 `NZ/kZ/CZ/cY` 与其日志 hooks/字段组件。会话列表、重启/删除确认、四个标签、就绪会话选择、原 HTML/CSS/文案、5 秒会话轮询保持一致。

日志仍使用独立 HTTP 资源接口，保留 queryModel、wire、server logs、HTTP 往返和 CC 内部日志五种模式，筛选、before/since 游标、1000 条上限、3 秒自动刷新、pending 记录详情更新、blob 延迟读取、200 条 promise LRU、JSON 展示和原样响应正文，以及复制反馈/失败处理。它不是用终端 WebSocket 代替日志功能。

终端继续用 `@xterm/xterm` 和现有 `src/terminal/fit.ts` 的 `PreservedFit` 实现实际单元格尺寸测量及 resize。已删除迁移初稿的空 `fit-shim.ts`，避免引入无功能的适配器及重复实现。PTY binary 输入、REPL 行编辑、ws-ticket、ws/wss URL、resize 消息、错误/关闭状态、重连和所有监听器清理与原实现一致。

`src/api/docker-console.ts` 的会话记录与日志记录改为明确 DTO；日志列表类型为接口实际返回的数组，restart/remove 保留数字槽位索引。URL、method、body、错误传播与缓存行为不变。

`docker-console-catalog.mjs` / `docker-console-seams.mjs` 验证 21 个冻结声明的 SHA-256，差分基线装配从原声明位置注入 `createDockerConsolePanels({copyText:Tf})`；当前生产入口直接在静态 TS 组合中调用同一工厂。`NZ` 在依赖它的账号详情工厂之前初始化；其他内部 helpers 均封装在类型化模块，不保留双重实现。Usage、System、Proxy 和账号详情阶段保留。

验证（2026-10-30）：

- `node --test test/docker-console-panels-migration.test.mjs`：15/15。对照冻结原声明比较 React 树、HTML、网络/状态/计时器 trace，并覆盖日志/会话/PTY/REPL 和真实 fit 尺寸。
- `node --test test/resource-api.test.mjs test/extended-resource-api.test.mjs test/docker-console-panels-migration.test.mjs`：26/26。
- `node --test test/docker-console-panels-migration.test.mjs test/frontend-preservation.test.mjs test/terminal-fit.test.mjs`：装配接线时 23/23（后来新增的生产接线断言亦通过）。
- 接线前 `tsc --noEmit`、`npm run build` 成功；生产构建 CSS 等价验证为 1719 项声明、58 个 `@property`。整合后最终构建和浏览器验收由本轮最终验证记录覆盖。

测试不调用真实 Anthropic、不改云服务器账号。Docker 实际验收采用保留的本地 `cc-refactor-domain` 隔离 Compose 项目；待所有模块接线结束后统一构建并验证。
