# 原控制台 API 与状态的 TypeScript 原地迁移

更新：2026-10-30。生产入口现为 `src/App.tsx` → `src/console-application.tsx` 的静态 TypeScript 组合；下文请求/状态差分机制继续保留，但原虚拟模块只用于测试，已不再用于 Vite 生产装配。

## 真实迁出范围

- `src/api/client.ts`：统一 `/api` fetch、原 `ApiError(status/code/detail)`、localStorage 的 `access_token`、JWT 到期前 120 秒刷新、刷新失败跳转、401 一次刷新后重试、JSON／文本响应。
- `src/store/console-state.ts`：明确的 `auth`、`features`、`sidebar`、`theme` 四个 Redux Toolkit slice；12 个命名 `createAsyncThunk`，覆盖 JSON／文本请求及原认证动作。
- `src/store/preserved-console.ts`：组件 selector 的兼容接线，以及浏览器主题／localStorage 副作用。这里不再有动态 key-value 状态引擎或 `createPreservedStore/dy`。
- `baseline/frontend/migration/preserved-console.mjs`：仅测试用基线装配器，移除旧 044—046 请求／token 实现、047 中的请求和三个 store、070 中的主题 store，以及 617 中的主题初始化 IIFE，替换为 TypeScript import 以进行分模块差分。Vite 已不再调用此脚本的虚拟模块。
- `src/App.tsx`、`src/main.tsx`、`src/store/index.ts`：生产入口通过一个 `Provider`、同一个 RTK store 和静态 `console-application.tsx` 组合现有控制台；原路由树位于严格 TS shell/router 模块，没有虚拟模块业务入口或平行页面。
- `src/api/*.ts`：27 个具名资源模块覆盖 clients/groups/users/license/system/docker-console、OAuth accounts、settings、alerts、plans、vendors、CC 模板、SK onboarding、代理、订阅、监控、发票、活动等资源。生产单例经 `preserved-console.ts` 的现有 RTK request thunk 使用既有 fetch/token/refresh/retry/error 链。
- 从冻结活动装配中把 **290 处直接 `Q(...)` 请求调用**迁到对应 TypeScript resource 方法：第一批 43 个；第二批 235 个固定接口，加 12 个动态 URL／方法调用。包括六个旧 license/system 包装方法及 Docker console 的 7 个 endpoint 与 blob cache。最终活动 JS 装配中无直接 `Q(...)` 资源请求。
- 动态调用没有用泛化 `request(path, options)`“API 层”伪装迁移：条件批量 token 导入仍按 SI/access 选各自 endpoint；代理测试仍保留 selected/disable-failed 两条路径；账号列表、生命周期、onboarding task、policy template 各自使用明确资源方法。此前记录的动态调用未覆盖项已迁入。
- DTO 使用显式 TS 类型及 `JsonValue`/`JsonObject`边界；保留旧页面产生的 JSON 序列化结果、查询串顺序、`encodeURIComponent`、HTTP method、AbortSignal、`"{}"`/预序列化 string，不为资源迁移额外做字段重命名或参数规范化。
- `baseline/frontend/migration/resource-api-seams.mjs`、`baseline/frontend/migration/extended-resource-seams.mjs` 在基线差分装配时 AST 识别严格白名单请求形状；未收录 path、headers、动态 method、重复选项或不支持的 body serializer 会 fail closed。`baseline/frontend/migration/dynamic-resource-seams.mjs` 记录少量动态 URL 构造边界。冻结 fixtures 保存迁移前请求表达式及构造片段，确保 seam 只改这些请求边界。

原只读 source 片段作为差分基线继续保留，旧业务实现不会进入运行包。后续批次已将页面、render、共享控件、语言 Context、权限守卫、路由 shell 和辅助算法全部迁入 TS/TSX，保留 DOM/props/className/文案等价。API 和状态层只是其中一部分，不将其单独的测试数冒充全项目验收。

## 保持的行为边界

- 控制台 JWT 和模型调用 sk 密钥分离；这里不接触数据面鉴权。
- auth 公开路径 401 不触发自动刷新；其他请求最多刷新一次并重放一次。
- 请求依然发送 `credentials: include`，已有 token 会覆盖调用方 Authorization；原 Content-Type 合并顺序保持。
- `/auth/me` 会话过期仍不执行强制跳转；其他普通 API 会话过期跳转 `/login`。
- `fetchMe`、`setUserFromToken` 保留原失败后清空 user／结束 loading；logout 即使后端失败也清 token；features 失败仍置 false。
- 登录／注册成功仍只更新原来更新的字段，不额外改变 loading、权限或表单分支。
- Redux rejected action 只携带临时数字句柄，组件收到的是原始 Error 实例，`instanceof ApiError` 及 status/code/detail 判断保持，不把错误伪装成普通对象。
- sidebar viewAs 与 theme 的 localStorage 键名、system-theme 监听和 dark class 操作保持。
- 不新增重试策略、刷新去重、权限策略或后端 DTO 验证算法。

## 第一阶段历史验证

以下 33/33 是 2026-10-29 的 API/状态阶段记录，不是当前全量前端最终测试数。当前结果见 `STATUS.md`。

2026-10-29：

```sh
npm test
npm run build
```

- 当时前端全套 **33/33** 通过，strict TypeScript 和 Vite 生产构建通过。Freshness 检查覆盖 API/装配脚本；仍是原要求的 single JS + CSS bundle。
- 新 API／状态差分 7/7：将原片段放入隔离 VM，新旧运行同样 HTTP 响应，比较所有 auth 动作、失败分支、请求体／请求头、token、刷新定时器、401 重试、原错误对象以及 sidebar 状态；另检查主题副作用、真实 React-Redux selector 和登录 render 不变。
- 源码保留 6/6：完整基线 hash、原业务 override、回调字段边界、页面装配、已迁出旧实现不执行、六角色路由／守卫保留。
- API 资源测试包含 43+235 个冻结请求的逐表达式对照、动态 URL/body/AbortSignal 对照、结果与错误对象身份检查、fail-closed 检查和 Docker blob 200 项 LRU/失败重试检查。290 处 direct request 均已移出页面片段；所有非请求表达式逐字节一致。
- 33/33 包含资源迁移、原界面/六角色路由装配、CSS 声明等价、RTK/auth、终端尺寸和 local launcher。生产构建 CSS 等价为 **1719 个声明、58 个 `@property`**；原 618 片段 hash 和 18 个迁移前 override 摘要继续受回归测试保护。

这些是代码／行为差分、构建和资源边界验证，不代表真实 Claude 上游调用或每个页面交互状态已做端到端验收。后续页面迁移和最终验收见 `STATUS.md`、`monitoring-console-typescript.md`、`console-shell-typescript.md` 及各业务迁移记录。

## 静态生产组合（2026-10-30）

生产入口直接导入 TS 页面及组件，所有工厂依赖同时受 strict 检查。整合时收敛了账号请求选项、批量运行、代理测试、上号任务/日志和系统显示等跨模块 DTO；没有用整对象强制转换让不兼容依赖通过。

Vite 插件现在为 `baseline/frontend/migration/console-assets.mjs`，只处理 favicon、原字体和构建摘要。`baseline/frontend/migration/build-inputs.mjs` 覆盖实际 TS、CSS、shell、依赖与第三方 parser 输入；冻结 source 片段和差分 seam 不再是生产编译依赖。旧 `baseline/frontend/public/assets/app-local.js` 不复制进 dist，也不是浏览器入口。
