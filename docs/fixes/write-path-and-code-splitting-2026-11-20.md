# 写入路径与前端分包（2026-11-20）

## 背景

`account-pool-loading-diagnosis-2026-11-18.md` 的“剩余边界”一节指出：`PostgresStore.transact()` 每次写入都会读取全部实体，包括全部请求日志和用量历史，然后克隆，再做全量差异比较。

`transact()` 有 95 处调用，其中包括网关每次代理请求都会走到的租约申请和日志写入。这些写入在全局写锁下串行执行，复制和比较又占用 Node 主线程，所以历史越多，同一进程里所有接口（包括控制台）越慢。

## 改动

### 1. `transact` 不再预读历史表（`server/src/domain/adapters.ts`）

- **按需加载的表**：`logs`、`usage`、`auditLogs`、`moderationLogs`、`alertDeliveries`、`onboardingEvents`。
- **初始状态**：这些表在 mutator 里是只追加的占位数组。`push` 只记录新行，不读库；`Array.isArray` 仍然为 true。
- **读取时的回退**：mutator 一旦读取了这些表（`length`、`find`、遍历、下标、整体替换等），本次运行会被丢弃，加载该表后在同一事务里重跑一次。被 mutator 自己 `try/catch` 吞掉的读取也会被识别出来。因此 mutator 在读取历史表之前做的外部副作用会执行两次；目前读取历史表的 mutator（清空日志/审计、失败历史、计费统计）都没有这类副作用。
- **追加的写入方式**：新行由 `appendHistoryRows`（`server/src/db/repository.ts`）直接插入，`ordinal` 从当前 `MAX(ordinal)+1` 开始，id 重复时报 `duplicate_id`，与原来的语义一致。
- **`insert()` 快速路径**：对上述表不再加载整表查重。
- **迁移 `011_history_ordinal_indexes.sql`**：为这些表建 `ordinal` 索引，让 `MAX(ordinal)` 走索引。

本地 PGlite 测量（绝对值偏高，看趋势）。“一次很小的写入”的耗时：

| 请求日志条数 | 改前 | 改后 |
|---|---|---|
| 0 | 10 ms | 9 ms |
| 10,000 | 370 ms | 8 ms |
| 20,000 | 770 ms | 9 ms |

正确性验证：

- 新旧实现执行同一组 22 步操作（追加、读取、push 后再读、抛错回滚、`insert` 及重复 id、整体替换、删除、清空后再追加），最终各表的内容和顺序完全一致。
- 服务端测试：546 项，新旧失败集合相同（52 项，均为环境原因）。
- Postgres 专项测试 28 个文件用 PGlite socket 实际运行，新旧结果逐文件一致。

### 2. 去掉剩余的无时间窗全量读取

- 供应商列表/详情的用量：`vendorView` 只汇总今日、7 天、30 天，所以只读最近 30 天。
- 供应商 CSV 导出：只读所选供应商名下账号的历史（时间范围仍是全部）。
- 公开 Key 用量查询：按 `client_id` 在 SQL 中过滤。
- 上号 worker 的 RPM：只读最近 60 秒。

### 3. `Server-Timing`

所有 `/api/` 响应带 `server-timing: app;dur=<毫秒>`。浏览器 Network 面板的 Timing 里能直接看到服务端耗时，用于区分后端慢、网络慢和前端渲染慢。

### 4. 前端分包（放宽了 `verify-build` 的单文件限制）

- `src/console-application.tsx` 只保留外壳和登录相关页面（`/auth`、`/auth/callback`、`/admin-login`）。其余页面的组装移到 `src/console-pages.tsx`，作为一个懒加载 chunk，在应用启动时立即开始下载，与会话检查并行。
- `@xterm/xterm`：打开 Docker 终端时才加载。
- 登录页 ASCII 鲨鱼引擎：登录卡片先渲染，背景随后加载。
- 页面 chunk 到达前：布局内显示 `PageSkeleton`（侧栏不动），`/key-usage` 自带一个 Suspense 骨架。注意 `ExistingRouteTreeProvider` 要求子元素就是 `<Routes>`，不能在外面再包 Suspense。
- `verify-build`：允许多个 JS chunk，但 `index.html` 只能引用一个入口，入口必须小于 1.2MB；CSS 仍是单文件。
- 没有给页面 chunk 加 `modulepreload`：实测登录页可用时间从约 450ms 变成约 1200ms，控制台只快约 90ms。

结果：

- 入口 JS 2,437KB → 468KB（brotli 后 123KB）；页面 chunk 1,602KB（334KB）；xterm 323KB；鲨鱼引擎 45KB。
- 实测条件：10Mbps、40ms RTT、CPU 降速 4 倍，接口用 mock 即时返回。

| 场景 | 改前 | 改后 |
|---|---|---|
| 登录页首次绘制 | ~950 ms | ~380 ms |
| 登录页可用 | ~1500 ms | ~450 ms |
| 控制台骨架出现 | ~900 ms | ~360 ms |
| 控制台页面内容就绪 | ~1410 ms | ~1000 ms |

- 39 个路由逐一打开，新旧行为一致，没有 chunk 加载错误。

## 未验证

- 生产库上的实际耗时：上线后看接口的 `server-timing`，以及写入是否仍然排队。
- Docker 终端：需要真实的 WebSocket，浏览器里没有实际打开过；只验证了类型检查和构建。
- `re2js`（141KB）在规则校验中被同步调用，没有拆分。

## 第二轮：减少打开页面前的串行往返（2026-11-20）

### 测量方法

在本地启动真实 API，连接 PGlite socket，写入 40 个账号、2 万条日志和对应的用量记录，再用前端实际打开页面，记录每个请求的发起和结束时间。

在 250ms 往返延迟下，账号池拿到数据前要经过 6 个串行往返：

1. HTML
2. 入口 JS
3. `/auth/me`
4. `/me/console-bootstrap`
5. 再一次 `/auth/me`（同时还有 bootstrap）
6. 页面自己的数据请求

另外核对过一个猜想并排除了：关掉后台的路由预取，各页面时间完全不变，所以预取不是瓶颈。

### 改动

- **`loadMe`**（`store/console-state.ts`）：`/auth/me` 与 `/me/console-bootstrap` 并行发出。bootstrap 的结果仍然只在主体与 `/auth/me` 校验出的主体一致时写入缓存（`client.startConsoleBootstrap()` 加 `apply()`），750ms 超时和水位判断都不变。
- **`connectConsoleUpdates`**：布局挂载时不再立刻重新校验一次会话（布局挂载本身就意味着刚校验完）。30 秒后的校验、切回标签页时的校验和推送触发的校验都保留。
- **当前页面的数据在启动时就发出**（`api/console-boot-reads.ts`）：
  - 按当前 URL，与 `/auth/me` 并行，发出该页面的第一批读取。
  - 页面挂载后，通过 `consoleApi.primeRead` 的一次性交接拿到这次响应：键里包含身份代次和缓存版本，10 秒过期，交接只发生一次，启动时的请求失败则页面照常自己请求。
  - 账号池默认列表的查询串改由 `pages/accounts/account-list-query.ts` 生成，页面和启动请求共用这个模块，保证两边的 URL 完全一致。
- **页面 chunk 预加载**：构建时生成 `console-preload-*.js`（外部脚本，因为 CSP 不允许内联）。只在控制台 URL 且已存有 token 时，让页面 chunk 与入口 JS 并行下载；登录页不受影响（只多一个 1KB 的脚本）。

### 结果

服务端已预热，3 次取中位数，单位为数据渲染完成（不再有骨架）的时间：

| 页面 | 网络往返 | 改前（HEAD） | 改后 |
|---|---|---|---|
| 总览 | 250ms | 1618 ms | 1423 ms |
| 账号池 | 250ms | 1899 ms | 1631 ms |
| 总览 | 50ms | 768 ms | 815 ms（与波动范围相当） |
| 账号池 | 50ms | 842 ms | 886 ms（与波动范围相当） |

验证：

- 前端测试：除 `personal log requests … bypass stale HTTP caches` 外全部通过。这一项原本就失败：`api/personal.ts` 在 11-19 的提交里去掉了 `cache: 'no-store'`，与本轮改动无关。
- 39 个路由的回归：与 HEAD 一致，没有 chunk 加载错误。

### 结论与局限

- 在本地的数据量下，各页面在 250ms 往返时都能在 1.7 秒内显示数据，复现不出“等很久”。
- 生产环境的慢更可能来自更大的数据量、服务器负载或网络。需要生产环境的 `server-timing` / TTFB 数据才能继续定位。
