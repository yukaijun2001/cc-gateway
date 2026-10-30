# 交互图表与 UI Kit 完整页迁移

`src/components/console-interactive-charts.tsx` 已实现原 compact stacked、stacked usage 和 multi-line 三个有状态 SVG 图表；`src/pages/ui-kit.tsx` 已实现完整 UI Kit 页。生产装配用具名 import 替换原 `h4`、`xf`、`I9`、`QK` 四个声明，共 29,246 字符。

保留原数据顺序、叠加顺序、轴刻度、数值格式、SVG path、鼠标坐标换算、最近点/索引算法、提示框左右定位、formatter 调用、空数据和负数处理。UI Kit 保留表单、按钮、图表、drawer/modal 开关、表格渲染与原文字/样式。未为重构新增特性或替换图表库。

`test/charts-kit-migration.test.mjs` 五组验证精确声明边界、拒绝源码漂移、完整 React/SSR HTML、坐标和路径字符串、hover/leave、formatter 调用参数，以及 UI Kit 的切换及弹层行为。原基线由独立 JSON fixture 保存。

2026-10-30：前端全套 **67/67** 通过，strict TypeScript、Vite、freshness、CSS declaration proof 均通过。CSS 保持 `style-C6SLSmbP.css`（1,719 声明、58 `@property`），JS 为 `index-hCbJVsZu.js`。没有新增依赖。

历史阶段快照：这批之后，活动 preserved-console 虚拟模块当时仍约 **1,999,261 字符 / 2,073,676 UTF-8 字节、707 个顶层函数声明**，包含尚未迁出的业务页、布局、编辑器和余下支持代码。此数字是装配源码量，不是压缩 bundle 大小，也不代表全部都是业务逻辑。这些后续页面现在均已迁移，生产入口已改为静态 TypeScript；本历史数字不再代表当前待办，当前验收见 `STATUS.md`。
