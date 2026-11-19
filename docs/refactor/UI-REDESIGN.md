# 控制台 UI 重构开发文档（交接用）

> 状态截至 2026-11-11。全部改动尚未提交（工作区约 77 个文件）。本文给接手的开发者或智能体使用：先读完第 1、2、7 节再动手。

## 1. 目标与边界

把 Claude Gateway 控制台的**视觉与组件风格**统一换成参考稿的风格：暖灰画布、白色圆角卡片、柔和阴影、唯一的紫色强调色、浅色状态标签、黑色主按钮、分段切换、大数字 KPI，同时支持明暗两套主题。

静态样板：[`ui-style-sample.html`](ui-style-sample.html)（用户已认可），包含设计变量和组件，可切换明暗主题。用浏览器直接打开即可。

**必须遵守**

- 只改样式：`className`、内联 `style` 的视觉属性、CSS 变量。
- 不改页面布局、信息架构、导航结构、路由、权限守卫、业务逻辑、接口调用、文案含义。
- 不新增参考稿里的功能：不加 AI 侧栏，不加 sparkline 或迷你图表，不加新的日期选择器。
- 不提交 git，除非用户要求。
- 截图验收时只记录真实看到的问题，不凭推测下结论。

**允许的结构性小改**

为修复截图里真实存在的视觉缺陷（重叠、截断、贴边），可以调整包裹层的 flex、wrap、padding、宽度和顺序。不得改变元素的功能和出现条件。例如 `/auth` 顶栏在窄屏上把提示文字换到第二行。

## 2. 当前状态

| 阶段 | 状态 |
| --- | --- |
| 退役冻结 CSS 校验门禁 | 完成：删除 `css-preservation.mjs`，`verify-build.mjs` 只保留包结构和新鲜度检查 |
| 设计变量（明 / 暗） | 完成 |
| 外壳（侧栏、主区） | 完成 |
| 共享组件 | 完成 |
| 页面批量替换 | 完成第一轮：61 个 tsx，去掉 uppercase 和 serif，统一字号、圆角、颜色变量 |
| 截图验收 | 管理端全部页面已用真实数据截图核对（2026-11-11），用户端和弹窗还没看，见第 6 节 |
| 文档 | 已更新 `README.md` 和 `CSS-FIRST.md` |

2026-11-11 在所有改动之后跑过 `tsc --noEmit`、`vite build` 和 `verify-build.mjs`，都通过了（在 Linux 容器里分步执行，等同于 `npm run build`）。接手后在 Mac 上再跑一次 `npm run build` 确认。

## 3. 样式架构（必读，有坑）

入口 `src/index.css`：

```css
@layer properties, theme, base, components, legacy-utilities, utilities;
@import "tailwindcss" source(none);
@source "./shell"; @source "./components"; @source "./pages";
@source "./locale"; @source "./App.tsx"; @source "./console-application.tsx";
@import "./styles/properties.css";
@import "./styles/theme.css";
@import "./styles/base.css";
@import "./styles/utilities.css";
@import "./styles/console.css";
@import "./styles/contrast.css";
```

| 文件 | 作用 |
| --- | --- |
| `styles/console.css` | **主设计变量**，`:root` 和 `.dark` 两套：canvas、background、card、primary、accent、border、input、shadow-*、font、color-gray-* |
| `styles/base.css` | 旧别名映射到新变量（`--surface`、`--ink*`、`--rule`、`--mute`），以及状态色 `--ok/warn/err/info` 和对应的 `-weak`、`--accent-weak/-hover/-ring`、`--hatch`、分组色 `--g-*` |
| `styles/theme.css` | `@theme static`，先用 `--*: initial` **清空所有 Tailwind 默认令牌**，再显式声明 |
| `styles/utilities.css` | 旧版手写 utility，位于 `@layer legacy-utilities` |
| `styles/contrast.css` | 图表配色 `--chart-*` |

几个坑：

1. **`@theme static` 清空了默认令牌。** 用到的断点、圆角、字号、阴影都必须在 `theme.css` 里声明，否则对应类名或 `md:` 之类的变体会**静默不生成**。之前 `md:` 全部失效就是这个原因，现已补上 `--breakpoint-sm..2xl`、`--radius-2xl`（16px）、`--radius-3xl`（20px）。
2. **层叠顺序。** 扫描生成的 utility 在最后的 `utilities` 层，会覆盖 `legacy-utilities` 里的同名类。新写的类名会自动生成，不用手写进 `utilities.css`。
3. **旧类名已被重新调值。** `rounded` 等于 8px（`utilities.css` 里改过），`rounded-sm` 等于 `calc(var(--radius) - 4px)`。
4. **新页面目录**如果不在上面的 `@source` 范围内，需要补一条 `@source`。
5. 推荐写法是任意值加变量，例如 `bg-[var(--surface)]`、`rounded-[10px]`。这和现有代码风格一致，不要引入新的语义类体系。

## 4. 设计规范

### 4.1 颜色变量（只用变量，不写死色值）

| 用途 | 变量 | 亮 | 暗 |
| --- | --- | --- | --- |
| 页面画布（侧栏背景） | `--canvas` | `#ececef` | `#0b0b0d` |
| 卡片 / 面板 | `--surface`（等于 `--card`） | `#ffffff` | `#1b1b1f` |
| 次级底色 / 表头 | `--surface-2`（等于 `--muted`） | `#f3f3f5` | — |
| 主文字 | `--ink` | `#17171c` | `#f3f3f5` |
| 次文字 | `--ink-2` | `#4f4f58` | `#b6b6be` |
| 弱文字 | `--ink-3` | `#8b8b94` | `#7f7f89` |
| 分隔线 / 卡片边框 | `--rule`（等于 `--border`） | `#e8e8ec` | — |
| 输入框边框 | `--input` | `#dcdce2` | — |
| 主按钮 | `--primary` / `--primary-foreground` | 近黑 / 白 | 近白 / 近黑 |
| 强调色（唯一） | `--accent` / `--accent-hover` / `--accent-weak` / `--accent-ring` | `#6a4cf5` | `#9d87ff` |
| 状态色 | `--ok` `--warn` `--err` `--info`，以及各自的 `-weak` 浅底 | | |
| 斜纹（锁定 / 冷却 / 空态） | `--hatch` | | |

`--color-gray-1..6`、`--color-red` 等旧变量**仍有定义**，所以旧页面不会坏，但它们属于旧风格。见到就替换：gray-1 换成 `--ink`，gray-2 换成 `--ink-2`，gray-3/4 换成 `--ink-3`，gray-5 换成 `--input`，gray-6 换成 `--rule`，red 换成 `--err`。

强调色要克制：只用于选中态、焦点环、链接、进度、关键数字的点缀。主操作按钮用黑色 `--primary`，不用紫色。

### 4.2 尺寸

- 正文 14px（`text-[14px]`），表格 13.5px，次要 12.5 到 13px，最小 12px。**不用 11px 及以下。**
- 页面标题 `text-[26px] font-semibold tracking-tight`，副标题 `text-[14px] text-[var(--mute)] mt-1`。
- 圆角：卡片 16px（`rounded-2xl`），主面板和登录卡 20px，输入框和按钮 10px（小号按钮 9px），分段内按钮 8px，标签胶囊用 `rounded-full`。
- 不用 `uppercase`，不用衬线字体。`font-mono` 只留给 ID、密钥、哈希、代码。

### 4.3 组件配方（直接复制）

```text
卡片     border border-[var(--rule)] rounded-2xl bg-[var(--surface)] shadow-[var(--shadow-xs)]
表格外框  同卡片，再加 overflow-x-auto
表头行    border-b border-[var(--rule)] bg-[var(--surface-2)] text-left text-[12.5px] font-medium text-[var(--ink-3)]
单元格    px-4 py-3（表头 px-4 py-2.5）；行 border-b border-[var(--rule)] hover:bg-[var(--surface-2)]
操作列    最右一列用 pl-4 pr-5，按钮组 flex flex-wrap gap-1.5 justify-end（不要贴卡片右边）
输入框    h-9 border border-[var(--input)] bg-[var(--surface)] px-3 text-[13.5px] rounded-[10px] shadow-[var(--shadow-xs)]
         hover:border-[var(--ink-3)] focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-ring)]
错误条    text-[13.5px] text-[var(--err)] bg-[var(--err-weak)] border border-[color-mix(in_oklab,var(--err)_18%,transparent)] rounded-[10px] px-3 py-2
```

优先直接使用共享组件，不要在页面里重写一遍：

| 组件 | 位置 | 说明 |
| --- | --- | --- |
| `ConsoleButton` | `components/console-buttons.tsx` | `variant`：`default` / `primary`（黑）/ `accent`（紫）/ `soft` / `ghost` / `danger`；`size`：`sm`（h-8）/ `md`（h-9） |
| `ConsoleCheckbox` / `ConsoleRadio` / `ConsoleToggle` | 同上 | |
| `ConsoleInput` / `ConsoleSelect` | `components/console-controls.tsx` | 自带焦点环；Select 自带箭头 |
| `SegmentedControl` | 同上 | 已 `flex-wrap`，选项多也不会截断 |
| `ConsoleBadge` | 同上 | `tone`：`ok` / `warn` / `err` / `info` / `mute` / `accent` |
| `ConsoleToolbar` / `FieldLabel` / `ConsoleSmallTag` | 同上 | |
| `ConsoleTable` | 同上 | 超过 200 行自动虚拟滚动，**不要改它的行为** |
| `MetricGrid` | 同上 | KPI 大数字（28px），**不加图表** |
| `ConsoleModal` / `ConsoleDrawer` / `ConsoleTooltip` | `components/console-overlays.tsx` | |
| `ConsoleDialog` | `shell/dialogs.tsx` | alert / confirm |
| `GroupBadge` | `components/group-badge.tsx` | 用 `--g-*` 分组色 |

### 4.4 外壳

`src/shell/console-shell.tsx` 里的 `ConsoleLayout`：

- 侧栏宽 248px，直接铺在 `--canvas` 上。
- 导航项选中态是白卡、细边、小阴影，图标变紫。
- 主区是白色面板，`md:my-2 md:mr-2 md:rounded-[20px] md:border md:shadow-sm`。
- 手机端顶栏高 h-14，侧栏抽屉加遮罩。
- 导航图标来自 `shell/navigation.ts` 的 `navigationIcon(path)`。新增路由时只需给它补一个图标映射，**导航数据和权限函数不能改**。
- 侧栏收起和展开：逻辑在 `shell/side-rail.tsx`（`useSidebarCollapse`、`useRailTip`），由 `ConsoleLayout` 使用。只在桌面端（≥768px）生效，手机端仍用原来的抽屉。
  - 展开时宽 248px，标题行右侧有收起按钮（PanelLeftClose）。收起后宽 72px，只显示图标；Logo 本身就是展开按钮，鼠标移上去会换成 PanelLeftOpen 图标。
  - 收起时：
    - 分组标题变成短分隔线；
    - 鼠标停在导航图标上时，右侧显示名称提示（全局只有一个提示气泡，导航滚动时隐藏）；
    - 当前页仍用白卡片标出；
    - 「用户视角 / 管理视角」缩成一个切换图标按钮，点一次切换；
    - 控制台标识移到 Logo 的悬停提示里。
  - 宽度过渡 200ms；开启「减少动态效果」时直接切换。快捷键是 Ctrl/⌘ + `\`。
  - 状态存在 localStorage 的 `cc.sidebarCollapsed`。没有存过时，宽度小于 1024px 默认收起，否则展开。原来的 sidebar store、导航数据和权限都没有改动。
- 账户菜单：`shell/account-wheel.tsx` 的 `AccountWheel`，按用户提供的「用户帐户菜单.md」（Soft Action Wheel）实现。它取代了原来侧栏左下角的用户卡片（头像、退出、语言、主题）。
  - 位置：桌面端在主面板右上角的吸顶条里；手机端在顶栏右侧。
  - 头像圆按钮是开关，打开后头像淡出，换成灰色 ×（旋转 45°，透明度降到 0.6）。
  - 五个动作沿四分之一圆弧（从正下方到正左方）展开：明亮、跟随系统、暗色、中英切换、退出。当前主题下面有一个小点；退出按钮是红色图标。
  - 用户名和邮箱显示在弧下方的小卡片里，跟随打开进度淡入。
  - 运动参数按文档：每帧 3 个子步的弹簧。打开时刚度 204.0625、阻尼 15.5，依次错开 20ms，有回弹过冲；关闭时刚度 820、阻尼 57，所有项同时向外散开，并模糊淡出。中途反向时从当前值接续。
  - 键盘：Enter/Space 或方向键打开并聚焦第一项（↑/← 聚焦最后一项）。项之间用方向键、Home/End 移动，Esc 关闭并把焦点还给头像。Tab 离开或点击外部时关闭。
  - 「减少动态效果」开启时直接跳到最终状态。材质（白色圆面、锥形渐变细边、内高光）在 `styles/console.css` 的 `.cg-wheel-face` 中，暗色主题有对应版本。
  - 退出、语言、主题仍调用原来的 `logout`、`setLocale`、`setTheme`，行为不变。

### 4.5 登录页（`/auth`、`/admin-login`，2026-11-11 重做）

- 背景：全屏 ASCII 鲨鱼海洋，来自 `src/vendor/ascii-sharks/`（MIT，源自用户提供的设计文稿「登录页.md」）。
  - 内嵌的两套字体已经去掉，画布改用自托管的 JetBrains Mono，引擎从 219KB 降到约 89KB。
  - 文稿自带的输入框和历史面板关闭（`showComposer: false`）。
  - 画布不可聚焦。
  - 新增 `splashAt(clientX, clientY)`。
  - 主题跟随 `<html class="dark">`。
  - 系统开启「减少动态效果」时，海洋停成静态画面。
- 布局：`pages/auth/auth-scene.tsx` 的 `AuthScene`。左上是站点名胶囊，右上是操作胶囊（管理员登录、语言切换），中间是 `AuthCard` 毛玻璃卡。左侧品牌栏和红色「管理请右上角登录」提示已删除。
- Claude 标志：`pages/auth/claude-mark.tsx` 的 `ClaudeMark`，把 `assets/claude-auth-logo.png` 当作 CSS mask，用 `currentColor` 填色。站点名胶囊和进度条都用它。
- 粒子标志（原小鲨鱼的位置）：`pages/auth/claude-particles.tsx` 的 `ClaudeParticles`，canvas 300×170，挂在卡片顶部上方。
  - 采样：读取 PNG 的 alpha 通道，按 2.5px 网格取约 410 个点；另有 3 圈 × 48 个点用作涟漪和散落的尘点。
  - 轮播：成形停留 3.6s → 炸散 1.1s → 聚拢 1.8s，两种形态交替：
    - 形态 0：平面标志，缓慢自转，有一道扫光；
    - 形态 1：3D 翻转的标志，下方有扩散的涟漪。
  - 聚拢时由中心向外依次到位。正在输入时（`look` 变化后 1.6s 内）暂停轮播，避免分散注意力。
  - 由 `AuthCard` 传入的 `mood` 驱动：
    - `idle` / `watch`：正常轮播，`watch` 时标志跟随光标横向偏移；
    - `shy`：聚焦密码框时，标志缩成约一半并放慢转速；
    - `busy`：请求中快速旋转，带拖尾；
    - `error`：`error` 变化时粒子变红、轻微炸散后重新聚拢，卡片同时左右晃一下；
    - `happy`：`celebrateKey` 变成新的非空值时整体大幅炸散再聚拢。
  - 鼠标靠近时粒子会被推开。颜色读取 CSS 变量 `--accent` / `--err`，切换主题时自动更新。开启「减少动态效果」时只画一帧静态标志。
- 交互：
  - 带 `data-splash` 的按钮点击时在海里溅起水花；
  - 步骤切换使用 `.auth-step` 回弹动画；
  - 进度条上有一个小 Claude 标志，滚动到当前步骤，同时呼吸式缩放；
  - 加载中显示三个冒泡点，代替原来的转圈。
- 样式：`styles/auth-scene.css`。
  - 高亮色：`.auth-motion` 作用域内把 `--accent` / `--ring` 覆盖成 Claude 标志色。亮色主题为 `#323544`，暗色主题为 `#cdcabb`。
  - 这个覆盖只影响登录页，控制台其他页面的配色不变。
- 验证码输入：`pages/auth/otp-capsule.tsx` 的 `OtpCapsule`，按用户提供的「验证码模块.md」实现。用到它的地方：`/auth` 的邮箱验证码步骤、`/auth` 和 `/admin-login` 的 2FA 步骤。原来的六格 `VerificationCodeInput` 已删除。
  - 视觉流程：胶囊展开成六格 → 输满 6 位自动提交 → 收拢成「验证中」→ 失败时变红、摇动，逐位清空后重新聚焦；成功时变成绿色「已验证」，约 0.75 秒后跳转。
  - 原文稿依赖 GSAP 和约 180KB 的内嵌 Inter 字体，这里改用纯 CSS 过渡（`.otp*` 样式），没有新增依赖。
  - 不实现原文稿的本地 123456 判定和 autoPlay 演示，改为调用真实接口 `/auth/2fa/verify`。
  - 卡片宽度不足 420px 时整体缩放，暗色主题使用 token 配色。
- 登录逻辑、接口、二次验证流程都没有改动。

### 4.6 加载骨架与失败重试（2026-11-18）

通用组件在 `src/components/skeleton.tsx`，样式是 `styles/console.css` 里 `@layer components` 中的 `.cg-skeleton`。

- 组件：
  - `SkeletonText`：文字行骨架条，放在带真实文字样式的元素里，行高和真实文字一致；
  - `Skeleton`：块状骨架，用于头像、徽章、图表；
  - `SkeletonRegion`：给读屏器的 `role=status`；
  - `SkeletonTableRows`；`ChartSkeleton`；
  - `LoadError`：错误信息加“重试”按钮。
- `ConsoleTable` 新增 `loading`、`skeletonRows`、`skeletonRowHeight`、`error`、`onRetry`：
  - 只在没有任何行时生效：首次加载显示真实表头加骨架行，失败显示 `LoadError`；
  - 刷新时保留旧数据，不切回骨架。
- 规则：
  - 骨架只在首次加载、还没有数据时出现；
  - 失败且没有数据时，骨架必须换成 `LoadError`，不能一直停在骨架；
  - 失败但已有数据时，保留数据，在上方给提示；
  - 统计数字在加载前用骨架，失败时用 “—”，不能显示 0 这类假数据；
  - 新增骨架要量一下：用浏览器对比骨架和加载后各标题的位置，差值应为 0。CLS 对整块替换不敏感，不能只看 CLS。
- 已接入的页面：
  - 控制台外壳：`shell/shell-skeleton.tsx`，会话确认前显示，替代原来的整屏 “Loading…”；
  - 总览：管理端 `admin-overview.tsx`，用户端 `overview.tsx`；
  - 账号池：
    - 统计块、Opus/Fable 用量面板、计数文字都有骨架；
    - 卡片骨架是 `AccountCardSkeleton`；
    - 列表模式用表格骨架；
    - 卡片内的用量窗口和模型用量在加载时显示行内骨架；
    - 详情抽屉用 `AccountDetailsSkeleton`，失败显示 `LoadError` 加重试；
  - 请求日志：管理端 `admin-logs.tsx`（行高 72px），用户端 `request-logs.tsx`；
  - 用户与客户端：`admin-users.tsx`。
- 其余数据页面的接入见下节。

### 4.7 剩余数据页面与详情加载（2026-11-18）

复用原有颜色、布局、接口与权限。新增的 `DataPanelSkeleton`、`SkeletonMetricGrid`、`SkeletonForm` 组合表格、统计卡片、图表和配置表单占位；实际图表仍在数据可用后挂载。没有新增依赖、接口或代码拆分。

| 页面组 | 已接入的读取区域 |
| --- | --- |
| 用户控制台 | 用量趋势与明细、令牌列表/待审/调用组/IP、套餐与待支付订单、账单钱包/图表/流水、订单初始预览 |
| 供应商 | 供应商列表和详情、授权选项及代理、异步用量查询的筛选/统计/明细 |
| 模板与账号 | 策略/CC/TLS 列表、CC 详情弹窗、新建账号模板及代理选项、预绑定预览、模型可用性、策略绑定、伪装配置、会话槽位 |
| 计费运营 | 管理套餐/订阅、模型定价与待核对计费、同步模型弹窗、活动列表/统计、管理 Key 用量 |
| 日志与观测 | 归档列表/详情、代理错误汇总/明细、请求日志详情、审核/审计日志、指标、模型映射、账号生命周期、告警各标签页 |
| 系统与上号 | 代理配置/授权、自动上号队列/规则/日志、日志推送配置和状态、系统主信息及独立配置、宿主机/网络质量、缓存/网络链路监控、Kibana 会话 |
| 次级入口 | 用户编辑/订阅预览、容器会话/日志列表/详情/内容读取、终端连接、登录状态确认/登录方式/登录回调、用户设置二维码读取 |

状态约定：

- 未有首次成功数据时显示骨架；成功返回空数组也记作已读取，不在同范围刷新时重新显示整块骨架。
- 失败显示原因和读取重试；已有数据刷新失败时保留旧数据。账号、供应商或查询范围改变后，失效旧请求，避免旧响应回填其他范围。
- 配置读取未完成或首次读取失败时，不展示可保存的默认值。系统主信息与独立 SMTP、审核、2FA 等配置分别保护。
- 重试沿用原读取接口。预绑定代理的既有只读预览接口使用 POST，重试仍是预览，不执行上号；支付、模型探测、授权提交与运行任务不被用作加载重试。
- 未查询的公开 Key 页、已由登录资料填充的设置页及静态 UI Kit 不制造加载状态。付款确认、异步任务排队、监控未启用或首轮采样等待保留原业务提示。
- 骨架不含真实金额、Token 或请求统计；动画遵守 `prefers-reduced-motion`。

本地验收使用被 Git 忽略的测试入口，在真实路由/组件中拦截读取响应，不连接生产或上游模型：

- 32 个数据路由首次读取检查均显示骨架；另检查设置页与未查询 Key 页保持无加载状态。
- 29 个路由模拟读取失败后退出骨架，显示错误和重试；11 个路由成功返回空数据后退出骨架。
- 账号组与请求日志详情验证失败后重试恢复；策略列表刷新失败保留旧内容；系统部分配置失败不出现可编辑字段或保存按钮。
- 账号组标题在加载和成功后坐标一致；390px 账单骨架无横向溢出，减少动态效果时动画为 `none`。其余页面的骨架高度按对应区域估算，未声称所有页面像素级零位移。
- TypeScript 检查、Vite 生产构建及单 JS/CSS Bundle 校验通过；请求日志分页 6 项回归通过。

## 5. 改动文件清单

- 样式：`src/index.css`、`src/styles/{base,console,contrast,theme,utilities}.css`
- 外壳：`src/shell/console-shell.tsx`、`dialogs.tsx`、`navigation.ts`（只新增了图标映射）
- 组件：`src/components/console-{buttons,controls,overlays,widgets,interactive-charts}.tsx`、`group-badge.tsx`
- 页面：`src/pages/**` 下约 60 个文件。`route-guards.tsx` 只把加载文字从 13px 改成 14px。`locale.tsx` 只改了切换按钮的默认字号。
- 构建：`scripts/verify-build.mjs`；删除了 `css-preservation.mjs`
- 文档：`README.md`、`docs/refactor/CSS-FIRST.md`、本文件、`ui-style-sample.html`

检查有没有越界改到逻辑：`git diff src/shell/navigation.ts src/pages/route-guards.tsx src/console-application.tsx`，应该只看到样式和图标映射的变化。

## 6. 页面验收状态

✅ 表示已截图核对且没有发现问题。⚠️ 表示源码已修，但还没截图确认。⬜ 表示没看过。

| 路由 | 状态 | 备注 |
| --- | --- | --- |
| `/auth`、`/admin-login` | ✅ | 明暗主题、1440 和 390 宽度都已核对 |
| `/admin/logs` 请求日志 | ✅ | 2026-11-11 用真实数据核对：「调用方断开」完整显示；手机上「自动刷新」不再折行 |
| `/admin/users` 用户与客户端 | ✅ | 2026-11-11 核对：操作列和卡片右边框之间有留白 |
| `/admin` 总览 | ✅ | 明暗、手机都看过。手机上 KPI 改为两列，单出来的那张占满整行 |
| `/admin/` 下其余 22 个页面 | ✅ | accounts、archived-accounts、proxies、vendors、vendor-usage、policy-templates、onboarding、cc-disguise、tls-profiles、groups、claude-openai-model-mappings、plans、campaigns、log-export、moderation-logs、key-usage、metrics、account-lifecycle、alerts、audit、system、host-monitor、system-monitor。明暗两种主题，1440 宽度 |
| `/usage` | ✅ | 管理员视角，明暗都看过 |
| `/`、`/logs`、`/usage`、`/clients`、`/billing`、`/plans`、`/settings`（用户视角） | ✅ | 2026-11-11 明暗都看过；手机看过 `/`、`/usage`、`/billing`、`/settings` |
| `/key-usage`、`/auth/callback`、`/checkout/result` | ✅ | 已迁到新风格，明暗都看过 |
| 新建令牌弹窗、手机导航抽屉 | ✅ | 弹窗明暗都看过；抽屉改为从顶栏下方展开，不再被顶栏遮住 |
| `/auth` 多种登录方式的切换栏 | ⚠️ | 已改成分段样式；当前环境只开了验证码登录，切换栏没显示出来 |
| 没看过的 | ⬜ | `/checkout/:planId`（本地没有套餐数据），`/admin/vendors/:id`、`/admin/proxy-errors/:id`、`/admin/kibana`；其余弹窗、抽屉、确认框 |

**开发模式下的已知现象**：`npx vite`（开发服务器）跑在 React StrictMode 下，从一个页面直接跳到另一个页面时，可能弹出红色的「signal is aborted without reason」提示。生产构建（`vite build` + `vite preview`）和线上原版都没有这个提示，所以截图验收请用生产构建。这和本次重构无关，不要为它改请求逻辑。

## 7. 待办（按优先级）

**P0：先确认能构建**

1. 在 Mac 上跑一次 `npm run build`。Linux 容器里已经分步跑通，见第 2 节。
2. ~~用管理员会话截图核对 `/admin/logs` 和 `/admin/users`~~：2026-11-11 已完成。

**P1–P3：已于 2026-11-11 完成**

- `checkout.tsx`、`key-usage`、`auth-callback` 迁到新风格；页面、外壳和组件里不再使用 `--color-gray-*`、`--color-blue/red/green/orange/purple`。
- 9 处卡片改为标准卡片配方，5 处内嵌框改成 12px 圆角；15 处 `text-[11px]` 改为 12px。
- 原生日期输入：通过 `color-scheme` 让暗色主题下的日期弹层跟着变暗，并柔化日历图标。仍然是原生控件，没有换成日期选择器。
- 总览和指标页：统计时间、时间范围和"刷新统计"按钮合到一行，按钮改成小号按钮样式。
- `/admin/system`：Started、Built 两项改用小号字，不再折行。
- `/settings`：危险区域的操作改成 danger 按钮，卡片改成浅红描边。
- `/admin/groups`：新建按钮不再被标题挤压。
- 侧栏底部的主题切换收紧了间距；手机端导航抽屉从顶栏下方展开。
- `MetricGrid` 在窄屏上改为两列，奇数个时最后一张占满整行。

**P4：可选**

- 参考稿的斜纹样式（`--hatch` 变量已定义，但还没用到）可以用在 `ConsoleTable` 的空态、锁定或冷却状态的标签上。写法见样板里的 `.pill.hatched` 和 `.empty`：`repeating-linear-gradient(135deg, var(--hatch) 0 1px, transparent 1px 7px)`。这只是视觉，不要新增状态。

**明确不做**：sparkline、AI 侧栏、日期选择器、改导航和路由、给内页加白卡套白卡之外的新容器层级。

## 8. 开发与验证

```bash
npm ci && npm --prefix src ci && npm --prefix server ci   # 依赖已在 Mac 上装好的话可跳过
npm --prefix server run build
npm run build      # tsc --noEmit && vite build && node scripts/verify-build.mjs
```

本地预览：

1. 启动 API：
   ```bash
   DATA_FILE=$PWD/src/.data/state.json ENABLE_DEVELOPMENT_ACCOUNTS=true PORT=3001 HOST=127.0.0.1 node server/dist/index.js
   ```
2. 在**仓库根目录**另开一个终端跑 `npx vite`（端口 5173；`/api` 会代理到 3001）。
3. 主题通过 `localStorage['cc.theme']` 设置：`light`、`dark` 或 `system`。管理视角是 `localStorage['cc.viewAs']='admin'`，只对平台管理员有效。

截图脚本建议：先调登录接口拿到 token，再把它写进 `localStorage.access_token`。表单自动填写之前容易超时。

- 管理员和供应商走 `POST /api/auth/admin-login`，body 是 `{"identifier","password"}`。
- 普通用户走 `POST /api/auth/login`。

**账号注意事项（重要）**

- `admin@local.test` 当前存储的密码与 `docs/DEVELOPMENT-ACCOUNTS.md` 里的不一致，会返回 401。**不要重置它的密码**，也不要改 `state.json`。需要管理员截图时，请用户提供可用的管理员凭据，或者由用户自己登录后截图。
- 2026-11-11 用过的验收方式：`npm run build`，然后执行 `VITE_API_PROXY=<线上地址> npx vite preview`。这样本地构建出的新前端会走线上 API 和真实数据。线上管理员账号开了 TOTP，登录分两步：先调 `/api/auth/admin-login`，再调 `/api/auth/2fa/verify`，验证码需要用户当场提供。截图时只打开页面，**不要点任何会写数据的按钮**。凭据和 token 不要写进仓库。
- `vendor-agent@local.test` 能登录，但它是供应商角色，访问 `/admin/logs`、`/admin/users` 等平台管理员页面会被 `RequirePlatformAdministrator` 重定向到 `/`。
- 不要对管理员账号发验证码登录：管理员账号的 `login_kinds` 只有 `admin`，验证码会被消耗并返回 403。
- 不要伪造 JWT，不要调用 `signConsoleToken`，不要设置 `OFFLINE_ADMIN_*` / `OFFLINE_USER_*`（会改写账号）。
- 不要打印或提交 `src/.data/.oauth-token-encryption-key`、密码哈希、`token_hash` 和 access token。

**Linux 容器里跑的额外步骤**（Mac 本机不需要）

`node_modules` 是在 macOS 上安装的，缺少 linux-arm64 原生绑定。不要改项目的 `node_modules`，而是：

```bash
mkdir -p /tmp/nb && cd /tmp/nb && npm init -y && npm i --no-save \
  @rolldown/binding-linux-arm64-gnu@<与 node_modules/rolldown 同版本> \
  lightningcss-linux-arm64-gnu@<同 lightningcss> \
  @tailwindcss/oxide-linux-arm64-gnu@<同 @tailwindcss/oxide>
export NODE_PATH=/tmp/nb/node_modules
```

Playwright 的 chromium 缺 `libXdamage.so.1`：用 `apt-get download libxdamage1`，`dpkg-deb -x` 解包，再设 `LD_LIBRARY_PATH`。

如果工具在每次命令结束时会杀掉后台进程，就要把 API、vite 和截图放在**同一条命令**里完成。

**测试说明**

- 旧前端基线 `baseline/frontend/`（含按旧 DOM className 断言的用例）已删除；构建脚本移到 `scripts/`，favicon/字体移到 `public/`，js-yaml 移到 `src/vendor/`。
- 当前仓库根目录没有 `test/` 目录，`npm test`（`node --test test/*.test.mjs`）可能匹配不到文件。这与本次重构无关，需要跟用户确认。

## 9. 交付标准

- `npm run build` 通过。
- 第 6 节所有路由都有明暗两张截图，手机宽度至少抽查用户侧和账号池；截图里没有截断、重叠、贴边、白底白卡失去层次、黑色焦点环、11px 小字。
- `git diff` 里没有路由、权限、导航数据、接口和业务逻辑的变化。
- 在本文第 6 节更新验收状态，并列出仍未验证的项。
