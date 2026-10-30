# 登录页面与验证码模块的原地迁移

后台登录页已从活动 JavaScript 装配迁入具名 TypeScript 页面；用户登录页中复用的步骤条、验证码输入与图标也已迁出。原路由、认证服务、Redux 状态、DOM、CSS 类名和文字保持。

| 现在的实现 | 原活动符号 | 范围 |
| --- | --- | --- |
| `src/pages/admin-login.tsx` | `fK` | 完整后台登录页，包括表单状态、提交、错误、令牌保存、角色跳转 |
| `src/pages/auth/auth-controls.tsx` | `aK`, `lK`, `oK`, `cK` | 步骤条、六位验证码输入、邮箱图标、加载点 |
| `src/pages/auth/auth-mode.ts` | `uK` | 登录模式选择 |

从活动虚拟模块中删除 **6 个声明、8,772 个字符**，通过同名 import 接入真实的新实现。它们不是占位包装组件；对应表单与输入处理代码实际位于 `src/pages`。新代码未使用 `any`、类型检查禁用标记或业务数据强制断言；没有增加依赖。

`src/api/profile.ts` 的后台登录请求和响应改为具名 `AdminLoginRequest` / `AdminLoginResponse`，HTTP 路径、请求 JSON 和返回对象不变。管理员表单仍经同一个 profile resource、RTK request thunk 和 console transport 调用 `/auth/admin-login`。

## 保持的行为

- 同时发送原 `identifier`、`email` 与原始 `password`，不改变空格或做额外规范化。
- 提交先清空错误、进入加载态，再发送请求。成功依次保存 token、写入 user/loading、跳转；所有退出路径均结束加载。
- `user.role === 'vendor'` 跳转 `/admin/accounts`，其他角色跳转 `/admin`；不修改旧角色规则。
- Error 显示原 message，非 Error 拒绝值显示原 `Login failed`。
- 验证码保持数字过滤、最后一位输入、退格、左右方向键、全选、粘贴数字截取、焦点移动、50ms 自动完成的原顺序。
- 原输入中的空格处理和字符串拼接方式完整保留，未借迁移修改验证码业务行为。

## 保护边界与验证

`baseline/frontend/migration/page-catalog.mjs` 固定每个活动声明的 SHA-256，`baseline/frontend/migration/page-seams.mjs` 仅移除唯一且摘要相符的声明。变更、重复、缺失时构建失败。`test/fixtures/pages-before-typescript.json` 独立保存迁移前完整代码。

`test/page-migration.test.mjs` 共 7 个测试组：

- 精确提取 6 个声明，其余所有路由与源码逐字节相同；拒绝边界漂移。
- 新旧 React 元素的类型、key、props、子元素顺序和实际 SSR HTML 对比。
- 后台登录初始、输入、错误和加载态，以及表单输入回调。
- 待定请求、完整请求 JSON、token/Redux/跳转执行顺序和六类角色数据。
- API、存储与导航失败后的提示和加载态恢复。
- 步骤、图标与模式选择的所有分支。
- 验证码字符过滤、焦点、方向键、退格、粘贴、空内容和自动完成定时器差分。

2026-10-30 已执行：

```sh
node --test test/page-migration.test.mjs
# 7 passed, 0 failed
npm test
# 48 passed, 0 failed
npm run build
# strict TypeScript + Vite + build freshness passed
# CSS declaration equivalence: 1719 declarations, 58 @property registrations
```

CSS 产物仍为 `style-C6SLSmbP.css`，本批 JavaScript 为 `index-Ds6yHgN4.js`。前端输入摘要现在递归覆盖 `src/pages`。原 618 片段和原业务 override 没有编辑，已有 hash 回归继续通过。

这些测试证明本批行为、请求和渲染等价，不代表所有控制台页面都已迁完或真实云端登录已验收。后续完整回调页、设置页与语言 Context 已迁移，见 `frontend-locale-settings.md`；路由守卫见 `frontend-guards-overlays.md`。用户登录/注册的完整状态机、其他大型业务页面和 RE2 编辑器仍需后续逐项迁移。
