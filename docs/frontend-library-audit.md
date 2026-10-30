# 原控制台第三方实现边界与保留性审计

原始审计日期：2026-10-29；最终入口更新：2026-10-30。以下 AST 边界保留作迁移历史与差分依据。当前生产入口已使用静态 TypeScript 组合，原始片段及已有 override 仅作测试基线，不再在 Vite 生产构建中拼接业务。没有创建第二套控制台页面。

## 识别方法

对按 manifest 顺序拼装的原始源码和当前覆盖源码分别进行 AST 声明、词法作用域、跨区引用分析；下面的外部标识列表是业务代码对该库区域的实际引用，不是仅按字符串搜索猜测。

位置为 JavaScript 字符索引（不是 UTF-8 字节偏移），区间左闭右开。所有执行代码修改都发生在装配结果，原始片段不改写。

| 实现 | 起点 | 终点 | 业务侧引用 |
| --- | --- | --- | --- |
| RE2JS 2.8.6 | `145-Bn.js:0` | `152-tu.js:66434`，`const F4 =` 前 | `Ov`，仅 `153-Yp.js` 使用 |
| 原 FitAddon | `194-cY.js:6460`，第 133 行 `var uY =` | 同文件 `8678`，第 184 行 `var rF =` 前 | `hY` |
| 原 xterm 主体 | `194-cY.js:8678` | `244-pZ.js:12157`，第 382 行 `const bZ =` 前 | `yZ` |
| 原 lucide 0.468.0 | `297-Wee.js:8503`，第 211 行 `const Jee =` | 同文件 `21559`，第 785 行 `ote =` 前 | 23 个图标组件 |
| 原 Recharts 及传递实现 | `376-Kne.js:86818`，第 1871 行 `function I6`；当前 override 对应 `105810`，第 2086 行 | `589-dye.js:15590`，第 503 行 `function Uz` 前 | 7 个图表组件 |

原图表大段内含 classnames、D3、lodash 类辅助、React-is、Redux/Immer/React-Redux 等传递实现。整段替换为白名单 `recharts` 包后，这些内嵌副本不再出现在应用源装配中；npm 包自身必要的传递依赖由锁文件管理。不能将“没有直接新增依赖”描述为“最终包完全不含传递依赖”。

未发现其他已列出的禁止库名称标识；这不构成对所有混淆片段的软件成分证明。

## 当前技术替换

- React、ReactDOM 和 Router 由 npm 包提供，保留原页面与原路由树；Router 外壳改为 `createBrowserRouter`。
- 原状态存储边界改接 Redux Toolkit；认证响应的 snake_case 只在网络边界适配，原组件看到的状态/action 接口不变。
- 图表别名：`zle=ResponsiveContainer`、`Mye=LineChart`、`pz=CartesianGrid`、`Sz=XAxis`、`kz=YAxis`、`pxe=Tooltip`、`wz=Line`。
- 图标用 `lucide-react` 的 `createLucideIcon` 创建，但保留原 23 组 SVG path 数据，不直接改成新版同名图标，避免图案变动。
- 终端使用 `@xterm/xterm` 6.0.0；`src/terminal/fit.ts` 在 strict TypeScript 下保留原尺寸计算、最小行列、滚动条宽度、clear-before-resize 与 no-op 行为，不新增 FitAddon npm 依赖。
- RE2JS 暂时保留原实现。JavaScript `RegExp` 与 RE2 的线性时间、正则语法和替换语义不等价，不能为消除依赖而静默改变业务行为。这是剩余的白名单外历史实现，需要明确记录，而不是宣称全部依赖迁移完成。

关键边界注意事项：

1. `194-cY.js` 前面的会话界面必须保留；`244-pZ.js` 后面的连接状态常量和 `245-CZ.js` 的 WebSocket 协议、输入/输出、重连和布局全部保留。
2. `297-Wee.js` 的 `lte` 图标与业务 `ote` 共用一个 const 声明，不能整片删除；必须重新开始 `const ote`。
3. `376-Kne.js` 前半是系统设置页面；`589-dye.js` 的 `Uz` 是业务时间格式化辅助。都不属于可删除库区。
4. `152-tu.js` 的 `F4` 及后续常量是业务规则，不属于 RE2JS。

## 已执行验证

```bash
node --test test/frontend-preservation.test.mjs test/terminal-fit.test.mjs
./node_modules/.bin/tsc --noEmit
```

## 2026-10-29 原地迁移复核

- **禁用依赖扫描**：当前 `package.json` 直接依赖与 `npm ls --depth=0` 一致，`npm run build` 的 TypeScript 与 Vite 生产构建可解析活动模块；本轮资源 API 层未增加任何外部 npm 包。扫描 `src/api/`、`src/store/`、`src/terminal/`、应用入口、最终装配和运行时代码，没有发现禁用包的直接依赖/import。
- RE2JS 是保留的真实业务实现，不是当前 npm 直接依赖：捕获的规则编辑器会用它实现 RE2 语义；没有换成行为不等价的 `RegExp`，也没有通过禁用规则编辑功能来减少引用。`baseline/frontend/public/assets/app-local.js` 属于留存文件，Vite `preservedAssets()` 没有将该 JS 复制进新 bundle；新 bundle 的原 RE2 功能来自受 hash 保护的捕获源码片段。
- **CSS/HTML 边界**：资源/API、状态和入口接线不触碰页面 render、DOM、className 或 CSS 源。最终 CSS-first 输出与既有样式数据比对为 **1719 个声明及 58 个 `@property` 注册一致**；原 `baseline/frontend/public/assets/index-BLD2d4ik.css` 基线摘要仍受测试验证。
- **来源片段边界**：`baseline/frontend/source/parts/` 全部 618 个 SHA-256 与 manifest 一致；18 个迁移前已存在的 override 摘要受测试保护（仅保留既有认证字段拼写例外）。迁移是在组装 seam 上实现，不改写或删除捕获片段。新旧 direct-resource 请求表达式及动态构造差分独立保存在 `test/fixtures/resource-api-before-typescript.json`、`extended-resource-before-typescript.json`、`dynamic-resource-before-typescript.json`。
- **资源边界**：290 个原 direct `Q(...)` 调用已迁入 27 个 strict TS 资源模块。页面请求 URL、method、序列化 body、query、AbortSignal、Promise/error 传递通过冻结表达式和动态端点差分；不支持的 endpoint/option/serializer 会使构建 fail closed。请求之外的页面源码逐字节不变。
- 最新验证：`npm run build` 成功；`npm test` 为 **33/33** 通过。测试包括原 HTML/页面/角色路由、认证状态差分、资源 API 差分、CSS-first、终端 fit 和本地启动代理；不等同真实云端或全页面浏览器端到端测试。

结果：8/8 测试通过，strict TS 检查通过。替换图表、图标和终端后的最终装配也重新执行同一组测试并通过。

- 618 个原始片段 SHA-256 与原 manifest 一致。
- 18 个迁移前已有业务 override 与原 Git HEAD 的冻结摘要一致，唯一允许的修改是登录响应 `accessToken → access_token`。
- 登录/回调页除明确的认证字段拼写和 URL 编码外保持完整源码一致。
- HTML 除构建入口引用外相同；原 CSS 整文件摘要相同，未新增覆盖样式。
- 超过 290 个业务页面/共享 UI 片段逐段确认出现在最终装配结果。
- 账户、用量、导航、六角色权限守卫和原路由树片段完整保留。
- 新旧 Fit 实现在 12 组尺寸/滚动条/小容器/无测量/无效 CSS/重复 fit 场景逐项比较，尺寸结果和 resize 调用一致。
- npm 固定版本源码确认仍提供 `_core._renderService.dimensions` 和 `clear()`，这是 fit 适配的内部边界；升级 xterm 时必须重新验证。

这些是源码、装配和尺寸行为回归，不是全页面截图像素比对，也不代表真实服务器终端 WebSocket、所有交互状态或上游业务已端到端验收。依赖版本变化可能改变库自身 DOM 输出，需结合真实浏览器验证，不应从源码保持直接推导视觉完全一致。


## 2026-10-30 RE2JS 迁移完成

上文“RE2JS 暂时保留”是前一阶段记录。本次已将规则算法迁为 strict TypeScript，并将原226390字节打包引擎从生产路径删除，改用版权头明确标注的同版本 `re2js@2.8.6` npm 包（精确锁定及lock integrity）。保留原语法、错误、线性匹配和替换行为；原引擎与npm引擎的264组匹配用例、规则解析、预览、捕获组、去重、块属性及资源限制差分全部通过。详见 `docs/refactor/console-widgets-typescript.md`。
