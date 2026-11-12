# CSS-first 样式源与构建校验

## 生产入口

`src/index.css` 实际导入锁定的 Tailwind CSS 4.2.2（`@import "tailwindcss" source(none)`），不导入预编译 stylesheet。

控制台视觉已重新设计（暖灰画布、白色圆角卡片、单一紫色强调色、浅色状态标签、黑色主按钮、分段切换），页面结构、路由、导航和业务逻辑不变。原 CSS 不再冻结，旧的“与原 CSS 声明逐项等价”校验已移除。

| 文件 | 内容 |
| --- | --- |
| `src/styles/theme.css` | `@theme static` 先 `--*: initial` 清除全部默认令牌，再显式声明字体、颜色、间距、断点、圆角、字号等。新增 Tailwind 令牌（例如断点）必须写在这里，否则对应的响应式变体不会生成。 |
| `src/styles/base.css` | 官方 preflight 与应用 base 规则。 |
| `src/styles/utilities.css` | 原控制台手写 utility，放在 `@layer legacy-utilities`。 |
| `src/styles/properties.css` | 兼容层与 `@property` 注册。 |
| `src/styles/console.css` | 明暗两套设计令牌（`--canvas`、`--surface`、`--accent`、`--ok/warn/err/info` 及其 `-weak` 背景、阴影、圆角）以及控制台、Recharts focus、xterm 规则。 |
| `src/styles/contrast.css` | 图表数据配色（`--chart-*`），与交互用的 `--accent` 分开。 |

层叠顺序固定为 `properties, theme, base, components, legacy-utilities, utilities`。扫描生成的 utility 位于最后的 `utilities` 层，因此组件里写的新类名会覆盖同名属性的旧手写 utility。

`src/index.css` 只用显式 `@source` 扫描 `shell/`、`components/`、`pages/`、`locale/`、`App.tsx` 与 `console-application.tsx`，不扫描 `node_modules`、fixtures 或 `vendor/`。新页面放在这些目录之外时需要补 `@source`。

## 可执行校验

```sh
npm run build
```

`scripts/verify-build.mjs` 对 `dist` 检查：

1. 恰好一个应用 JS、一个 CSS。
2. CSS 含 Tailwind v4 `@property --tw-` 注册以及 theme / base / components / utilities 层。
3. `dist/build-manifest.json` 的前端输入摘要与当前源码一致（构建未过期），入口为 `src/console-application.tsx`，且由 TypeScript 模块构建。

旧的冻结 CSS 快照（`index-BLD2d4ik.css`）、捕获 bundle 和按旧 DOM className 断言的基线用例已随 `baseline/frontend/` 一并删除（2026-11-11）。

视觉改动没有自动化像素校验，需要在浏览器里分别检查明暗两种主题。

## Docker 路径契约

生产 API 的唯一 Dockerfile 为 `server/Dockerfile`，构建上下文为仓库根目录。Compose 已同步；不存在第二份 `docker/Dockerfile`。

根 `.env.example` 仅供本地源码开发，使用数据库/JWT 占位值；云端 Docker 继续使用 `docker/.env` 和 `docker/secrets`，由云服务器上的安装脚本创建和保留。
